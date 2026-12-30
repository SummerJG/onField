import { motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CircleAlert, Download, FileSpreadsheet, ImagePlus, Sparkles, Trash2, UserPlus } from 'lucide-react'
import { Badge, IconTile } from '../components/ui'
import type { Photo } from '../data/types'
import { STUDENT_SHEET, columns } from '../lib/columns'
import { TODAY, fmt, realToday } from '../lib/derive'
import { canDownload, openFiles, sampleFiles, saveWorkbook, toPhoto } from '../lib/files'
import { compare, parseSheets, statusFrom, type Cell, type Issue, type Kind, type Parsed } from '../lib/importer'
import { go } from '../lib/route'
import { useStore } from '../lib/store'

interface Preview extends Parsed { title: string; kinds: Record<string, Kind>; photoCount: number; pics: { id: Record<string, string>; field: Record<string, Photo[]> } }
const kindTone: Record<Kind, string> = { 신규: 'bg-dusk text-white', 변경: 'bg-lemon text-ink', 동일: 'bg-[#e6e8ec] text-thunder' }
const basic = ['year', 'number', 'name', 'gender', 'department', 'grade', 'room', 'special', 'certs']
const work = ['company', 'job', 'teacher', 'visitTeacher', 'start', 'plannedEnd', 'actualEnd', 'returnDate', 'returnReason', 'hireDate', 'agreement', 'note']
const need = new Set(['year', 'number', 'name', 'gender', 'department', 'room'])
const schoolYear = () => { const [y, m] = realToday().split('-').map(Number); return String(m < 3 ? y - 1 : y) }

export default function Import() {
  const { data, visits, importData, clearData, notify } = useStore()
  const [view, setView] = useState<Preview | null>(null)
  const [overwrite, setOverwrite] = useState(false)
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const [error, setError] = useState('')
  const [sure, setSure] = useState(false)
  const [form, setForm] = useState<Record<string, string>>({ year: schoolYear(), grade: '3' })
  const [formErrors, setFormErrors] = useState<Issue[]>([])

  const show = (title: string, p: Parsed, pics: Preview['pics'] = { id: {}, field: {} }, photoCount = 0) => {
    setOverwrite(false)
    setView({ ...p, title, pics, photoCount, kinds: Object.fromEntries(p.bundles.map((b) => [b.student.id, compare(data, b)])) })
    requestAnimationFrame(() => document.getElementById('preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const take = async (files: File[]) => {
    if (!files.length) return
    setBusy(true); setError(''); setView(null)
    try {
      const { books, images, problems } = await openFiles(files)
      if (!books.length && !images.length) { setError(problems.map((x) => `${x.where}: ${x.text}`).join('\n')); setBusy(false); return }
      const p: Parsed = books.length ? parseSheets(books.flatMap((b) => b.sheets), realToday(), data.bundles) : { bundles: [], visits: [], errors: [], warnings: [] }
      p.errors.push(...problems)
      // 사진은 파일 이름의 학번으로 학생을 찾는다. 같은 학번이 여러 학년도에 있으면 최근 학년도로 연결한다.
      const byNumber = new Map([...data.bundles, ...p.bundles].sort((a, b) => a.student.year - b.student.year).map((b) => [b.student.number, b.student.id]))
      const pics: Preview['pics'] = { id: {}, field: {} }
      let n = 0
      for (const f of images) {
        const m = /^(\d+)(?:[\s_-]+(.+))?\.\w+$/.exec(f.name.normalize('NFC')), id = m && byNumber.get(m[1])
        if (!id) { p.warnings.push({ where: f.name, text: '파일 이름의 학번과 맞는 학생이 없습니다.' }); continue }
        try {
          const photo = await toPhoto(f, m[2] ?? '증명사진')
          if (m[2]) (pics.field[id] ??= []).push(photo); else pics.id[id] = photo.url
          n++
        } catch { p.errors.push({ where: f.name, text: '사진을 읽을 수 없습니다. JPG나 PNG로 바꿔 주세요.' }) }
      }
      show(files.length === 1 ? files[0].name : `${files[0].name} 외 ${files.length - 1}개`, p, pics, n)
    } catch (e) { setError(`파일을 처리하지 못했습니다. (${e instanceof Error ? e.message : '알 수 없는 오류'})`) }
    setBusy(false)
  }
  const latest = useRef(take)
  latest.current = take
  // 점선 밖에 놓아도 브라우저가 파일을 열어 버리지 않고 똑같이 읽는다.
  useEffect(() => {
    const stop = (e: DragEvent) => { e.preventDefault(); setOver(e.type === 'dragover') }
    const drop = (e: DragEvent) => { stop(e); void latest.current([...(e.dataTransfer?.files ?? [])]) }
    addEventListener('dragover', stop); addEventListener('dragleave', stop); addEventListener('drop', drop)
    return () => { removeEventListener('dragover', stop); removeEventListener('dragleave', stop); removeEventListener('drop', drop) }
  }, [])

  const count = (k: Kind) => (view ? Object.values(view.kinds).filter((x) => x === k).length : 0)
  const total = count('신규') + (overwrite ? count('변경') : 0)
  const visitCount = view?.visits.reduce((a, v) => a + v.students.length, 0) ?? 0
  const ready = !!view && (total > 0 || visitCount > 0 || view.photoCount > 0), applyText = total ? `학생 ${total}명 적용하기` : '적용하기'
  const apply = () => {
    if (!view) return
    importData(view, overwrite, view.pics)
    notify(total ? `학생 ${total}명을 적용했습니다.` : '적용했습니다.')
    setView(null)
    go('dashboard')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const cols = columns.filter((c) => form[c.key]?.trim())
    const cells: Cell[][] = [columns.map((c) => c.header), columns.map((c) => (cols.includes(c) ? form[c.key] : null))]
    const p = parseSheets([{ sheet: STUDENT_SHEET, data: cells }], TODAY)
    setFormErrors(p.errors)
    if (p.errors.length || !p.bundles.length) return
    // 한 명을 넣는다고 기준일이 바뀌지 않게 한다.
    p.today = data.today
    if (compare(data, p.bundles[0]) !== '신규') { notify('이미 있는 학번입니다. 바꿀 내용을 확인해 주세요.'); return show('직접 입력', p) }
    importData(p, false)
    notify(`${p.bundles[0].student.name} 학생을 등록했습니다.`)
    setForm({ year: form.year, grade: form.grade, department: form.department, room: form.room })
  }
  const input = (key: string) => {
    const c = columns.find((x) => x.key === key)!
    const props = { id: `new-${key}`, value: form[key] ?? '', required: need.has(key), className: 'field mt-1 font-normal' }
    const set = (v: string) => setForm({ ...form, [key]: v })
    const choices = key === 'gender' ? ['남', '여'] : key === 'agreement' ? ['제출', '미제출'] : null
    return (
      <label key={key} className={`text-[14px] font-semibold ${key === 'certs' ? 'col-span-full' : ''}`}>{c.header}{need.has(key) && <span className="text-rose"> *</span>}
        {choices ? <select {...props} onChange={(e) => set(e.target.value)}><option value="">선택</option>{choices.map((o) => <option key={o}>{o}</option>)}</select>
          : <input {...props} type={c.date ? 'date' : 'text'} inputMode={['year', 'number', 'grade', 'room'].includes(key) ? 'numeric' : undefined} placeholder={key === 'certs' ? '전산회계 1급(2026-05-08), 컴퓨터활용능력 2급' : undefined} onChange={(e) => set(e.target.value)} />}
      </label>
    )
  }

  return (
    <div className="mx-auto max-w-[1312px] px-5 py-7 md:px-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[32px] leading-tight font-bold tracking-tight">학생 등록</h1><p className="mt-1 text-ink-2">{data.bundles.length ? `현재 학생 ${data.bundles.length}명, 기준일 ${fmt(TODAY)}` : '아직 등록된 학생이 없습니다. 엑셀을 올리면 모든 화면에 반영됩니다.'}</p></div>
        {canDownload && <button type="button" className="btn-line" onClick={() => void saveWorkbook('onfield_빈양식.xlsx', [], [])}><Download size={18} />빈 양식 받기</button>}
      </div>

      <section className="mt-6 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <label className={`card grid min-h-[250px] cursor-pointer place-content-center justify-items-center gap-1 !border-2 border-dashed p-6 text-center transition-colors has-focus-visible:outline-2 ${over ? '!border-dusk bg-dusk-soft' : '!border-dusk/35 hover:!border-dusk'}`}>
          <motion.span animate={{ y: over ? -6 : 0 }}><IconTile icon={FileSpreadsheet} tone="olive" size={64} /></motion.span>
          <b className="mt-3 text-xl">{busy ? '파일을 읽는 중입니다' : '엑셀 파일을 여기에 놓으세요'}</b>
          <span className="text-ink-2">.xlsx 파일, 사진, 사진을 묶은 zip을 함께 올릴 수 있습니다.</span>
          <span className="btn-ink mt-3">파일 고르기</span>
          <input id="import-files" type="file" multiple disabled={busy} className="sr-only" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; void take(f) }} />
        </label>
        <div className="grid gap-4">
          <div className="card p-5"><div className="flex items-center gap-3"><IconTile icon={Sparkles} tone="lemon" /><h2 className="font-bold">예시로 체험하기</h2></div><p className="mt-2 text-ink-2">가상 학생 48명의 엑셀과 사진 9장을 불러옵니다. 적용하기 전에 내용을 볼 수 있습니다.</p><button type="button" className="btn-ink mt-3 w-full" disabled={busy} onClick={() => { setBusy(true); void sampleFiles().then(take).catch(() => { setBusy(false); setError('예시 파일을 불러오지 못했습니다.') }) }}>예시 파일 불러오기</button></div>
          <div className="card p-5"><div className="flex items-center gap-3"><IconTile icon={ImagePlus} /><h2 className="font-bold">사진 파일 이름</h2></div><p className="num mt-2 text-ink-2"><b className="text-ink">30101.jpg</b> 증명사진<br /><b className="text-ink">30101_전표입력.jpg</b> 현장실습 사진</p></div>
        </div>
      </section>
      {error && <p role="alert" className="mt-4 rounded-xl bg-peony-soft px-4 py-3 whitespace-pre-line text-rose">{error}</p>}

      {view && (
        <motion.section id="preview" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="card mt-4 scroll-mt-40 overflow-hidden lg:scroll-mt-4">
          <div className="p-5 md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold tracking-tight">파일을 읽었습니다. 아직 적용 전입니다</h2>{ready && <button type="button" className="btn-ink" onClick={apply}>{applyText}</button>}</div>
            <p className="text-ink-2">{view.title}{view.today && ` · 파일의 기준일 ${fmt(view.today)}`}</p>
            <dl className="mt-5 grid grid-cols-3 gap-y-4 md:grid-cols-6">
              {[['신규 학생', count('신규')], ['변경', count('변경')], ['동일', count('동일')], ['순회지도', visitCount], ['사진', view.photoCount], ['오류', view.errors.length]].map(([k, v]) => <div key={k}><dt className="text-[14px] text-ink-2">{k}</dt><dd className={`big text-3xl ${k === '오류' && v ? 'text-rose' : ''}`}>{v}</dd></div>)}
            </dl>
            {[['적용되지 않는 내용', view.errors, 'bg-peony-soft text-rose'], ['확인이 필요한 내용', view.warnings, 'bg-lemon-soft text-ink']].map(([title, items, tone]) => (items as Issue[]).length > 0 && (
              <div key={title as string} className={`mt-4 rounded-2xl p-4 ${tone}`}><p className="flex items-center gap-2 font-bold"><CircleAlert size={18} />{title as string}</p><ul className="mt-1.5 max-h-44 overflow-y-auto">{(items as Issue[]).map((x, i) => <li key={i}><b className="num font-semibold">{x.where}</b> {x.text}</li>)}</ul></div>
            ))}
            {count('변경') > 0 && <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl bg-well p-4"><input id="overwrite" type="checkbox" className="mt-1 size-5 accent-dusk" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} /><span><b>이미 있는 학생 {count('변경')}명도 새 내용으로 바꾸기</b><span className="block text-ink-2">체크하지 않으면 기존 내용을 그대로 둡니다. 새 파일에 없는 과거 실습 이력은 지우지 않습니다.</span></span></label>}
          </div>
          {view.bundles.length > 0 && (
            <div className="max-h-[420px] overflow-auto border-t border-line">
              <table className="num w-full min-w-[860px] text-left whitespace-nowrap">
                <thead className="sticky top-0 bg-white"><tr className="text-[14px] shadow-[inset_0_-1px_0_#1b2d55]">{['구분', '학번', '이름', '성별', '학과·반', '실습 상태', '기업', '보유 자격증'].map((h) => <th key={h} className="px-3 py-2.5 font-semibold first:pl-7">{h}</th>)}</tr></thead>
                <tbody>{view.bundles.map((b) => { const it = [...b.internships].sort((x, y) => y.start.localeCompare(x.start))[0]; const k = view.kinds[b.student.id]; return (
                  <tr key={b.student.id} className="border-b border-line"><td className="py-2 pr-3 pl-7"><span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${kindTone[k]}`}>{k}</span></td><td className="px-3">{b.student.number}</td><td className="px-3 font-semibold">{b.student.name}</td><td className="px-3">{b.student.gender}</td><td className="px-3 text-ink-2">{b.classRoom.department} {b.classRoom.room}반</td><td className="px-3"><Badge status={it ? statusFrom(it, b.returns.some((r) => r.internshipId === it.id), b.employments.some((e) => e.internshipId === it.id), view.today ?? realToday()) : '실습 전'} /></td><td className="px-3">{it ? b.companies.find((c) => c.id === it.companyId)?.name : ''}{b.internships.length > 1 && <span className="text-ink-2"> 외 {b.internships.length - 1}건</span>}</td><td className="px-3 pr-7 text-ink-2">{b.certificates.map((c) => c.name).join(', ')}</td></tr>
                ) })}</tbody>
              </table>
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2 border-t border-line p-4 md:px-7"><button type="button" className="btn-line" onClick={() => setView(null)}>취소</button><button type="button" className="btn-ink" disabled={!ready} onClick={apply}>{applyText}</button></div>
        </motion.section>
      )}

      <form onSubmit={submit} noValidate className="card mt-4 p-5 md:p-7">
        <div className="flex items-center gap-3"><IconTile icon={UserPlus} /><div><h2 className="text-xl font-bold">직접 입력</h2><p className="text-ink-2">한 명씩 등록할 때 씁니다.</p></div></div>
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">{basic.map(input)}</div>
        <details className="mt-4 rounded-2xl bg-well p-4"><summary className="min-h-8 font-semibold">현장실습 정보도 입력하기</summary><p className="mt-1 text-[14px] text-ink-2">실습을 했다면 기업명, 시작일, 예정 종료일이 필요합니다. 상태는 날짜로 계산됩니다.</p><div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">{work.map(input)}</div></details>
        {formErrors.length > 0 && <ul role="alert" className="mt-4 rounded-xl bg-peony-soft px-4 py-3 text-rose">{formErrors.map((x, i) => <li key={i}>{x.text}</li>)}</ul>}
        <button className="btn-ink mt-5">학생 등록</button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[60ch] text-[14px] text-ink-2">시연판입니다. 올린 내용은 이 브라우저에만 저장되고 서버로 보내지 않습니다. 공용 컴퓨터에서는 실제 학생 정보를 올리지 마세요.</p>
        {data.bundles.length > 0 && (sure
          ? <span className="flex flex-wrap items-center gap-2"><b>학생 {data.bundles.length}명과 방문 기록 {visits.length}건을 모두 지울까요?</b><button type="button" className="btn-line" onClick={() => setSure(false)}>취소</button><button type="button" className="btn bg-rose text-white" onClick={() => { clearData(); setSure(false); setView(null); notify('모두 비웠습니다.') }}>모두 지우기</button></span>
          : <button type="button" className="btn bg-peony-soft text-rose" onClick={() => setSure(true)}><Trash2 size={17} />전체 비우기</button>)}
      </div>
    </div>
  )
}
