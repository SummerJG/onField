import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState, type FormEvent } from 'react'
import { FileText, ImagePlus, Upload, X } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { useLightbox } from '../components/Lightbox'
import type { Photo, VisitStudent } from '../data/types'
import { toPhotos } from '../lib/files'
import { TODAY, active, companyOf, studentOf, teacherName, uniq } from '../lib/derive'
import { REPORT_TYPES, checkReport } from '../lib/reports'
import { load, remove, save } from '../lib/storage'
import { useStore } from '../lib/store'

/** 선택 목록은 관리 화면에서 바꿀 예정이다. 학교에서 쓰는 명칭 확인 필요. */
const methods = ['기업 방문', '전화 상담', '온라인 면담']
interface Draft { owner: string; companyId: string; ids: string[]; date: string; method: string; interview: string; entries: Record<string, VisitStudent> }

export default function VisitForm({ seed, onDone }: { seed: string; onDone: () => void }) {
  const { me, addVisit, notify } = useStore()
  const zoom = useLightbox()
  const allowed = active.filter((i) => me!.role === '관리자' || [i.visitTeacherId, i.teacherId].includes(me!.name))
  const first = allowed.find((i) => i.studentId === seed)
  const saved = seed ? undefined : load<Draft | undefined>('draft', undefined)
  const restored = saved?.owner === me!.id && saved.ids.every((x) => allowed.some((i) => i.id === x)) ? saved : undefined
  const [d, setD] = useState<Draft>(restored ?? { owner: me!.id, companyId: first?.companyId ?? '', ids: first ? [first.id] : [], date: TODAY, method: methods[0], interview: '', entries: {} })
  const [photos, setPhotos] = useState<Photo[]>([])
  const [report, setReport] = useState<File>()
  const [error, setError] = useState('')
  const set = (p: Partial<Draft>) => { setD((x) => ({ ...x, ...p })); setError('') }
  useEffect(() => { if (!seed && d.companyId) save('draft', d) }, [d, seed])

  const people = allowed.filter((i) => i.companyId === d.companyId)
  const entry = (id: string): VisitStudent => d.entries[id] ?? { internshipId: id, work: '', adapt: '', note: '', followup: '' }
  const write = (id: string, k: 'work' | 'adapt' | 'note' | 'followup', v: string) => set({ entries: { ...d.entries, [id]: { ...entry(id), [k]: v } } })
  const drop = (url: string) => setPhotos(photos.filter((p) => p.url !== url))
  const attach = async (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])]
    input.value = ''
    const r = await toPhotos(files)
    setPhotos((p) => [...p, ...r.photos.filter((x) => !p.some((y) => y.url === x.url))])
    if (r.failed.length) setError(`읽을 수 없는 사진입니다: ${r.failed.join(', ')}`)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!d.companyId) return setError('기업을 골라 주세요.')
    if (!d.ids.length) return setError('지도한 학생을 한 명 이상 골라 주세요.')
    if (d.date > TODAY) return setError('방문일은 기준일보다 뒤일 수 없습니다.')
    const early = people.find((i) => d.ids.includes(i.id) && i.start > d.date)
    if (early) return setError(`${studentOf(early.studentId).name} 학생은 이 날짜에 아직 실습을 시작하지 않았습니다.`)
    const empty = report ? undefined : d.ids.find((id) => !entry(id).work.trim())
    if (empty) return setError(`${studentOf(people.find((i) => i.id === empty)!.studentId).name} 학생의 근무 상황을 적거나 보고서 서식을 올려 주세요.`)
    addVisit({ companyId: d.companyId, date: d.date, teacherId: me!.name, method: d.method, interview: d.interview.trim(), students: d.ids.map(entry) }, photos, report)
    remove('draft')
    notify(`${d.ids.length}명의 순회지도를 기록${report ? '하고 보고서를 제출' : ''}했습니다.`)
    onDone()
  }

  return (
    <form onSubmit={submit} noValidate className="px-6 pt-7 md:px-9">
      <h2 className="pr-12 text-[28px] font-bold tracking-tight">방문 기록 작성</h2>
      <p className="text-ink-2">방문 교사 {me!.name}{restored && ' · 작성하던 내용을 불러왔습니다'}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <label className="font-semibold sm:col-span-3">기업<select id="visit-company" className="field mt-1.5 font-normal" value={d.companyId} onChange={(e) => set({ companyId: e.target.value, ids: [], entries: {} })}><option value="">방문한 기업 선택</option>{uniq(allowed.map((i) => i.companyId)).sort().map((c) => <option key={c} value={c}>{companyOf(c).name} ({allowed.filter((i) => i.companyId === c).length}명)</option>)}</select></label>
        <label className="font-semibold">방문일<input id="visit-date" type="date" max={TODAY} className="field mt-1.5 font-normal" value={d.date} onChange={(e) => set({ date: e.target.value || TODAY })} /></label>
        <label className="font-semibold sm:col-span-2">지도 방식<select id="visit-method" className="field mt-1.5 font-normal" value={d.method} onChange={(e) => set({ method: e.target.value })}>{methods.map((m) => <option key={m}>{m}</option>)}</select></label>
      </div>
      {d.companyId && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <fieldset className="mt-6"><legend className="font-semibold">지도한 학생</legend>
            <div className="mt-2 flex flex-wrap gap-2">{people.map((i) => { const s = studentOf(i.studentId), on = d.ids.includes(i.id); return (
              <label key={i.id} className={`flex min-h-14 cursor-pointer items-center gap-2.5 rounded-2xl border-2 py-1.5 pr-4 pl-2 font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${on ? 'border-dusk bg-dusk-soft' : 'border-transparent bg-well'}`}><input type="checkbox" className="sr-only" checked={on} onChange={() => set({ ids: on ? d.ids.filter((x) => x !== i.id) : [...d.ids, i.id] })} /><Avatar student={s} size={40} /><span>{s.name}<span className="block text-[13px] leading-tight font-normal text-ink-2">{teacherName(i.visitTeacherId)}</span></span></label>
            ) })}</div>
          </fieldset>
          <div className="mt-6"><p className="font-semibold">보고서 서식</p>
            {report ? <p className="mt-2 flex items-center gap-2 rounded-xl bg-dusk-soft py-1.5 pr-1.5 pl-4"><FileText size={18} className="shrink-0 text-dusk" /><span className="min-w-0 flex-1 font-medium break-all">{report.name}</span><button type="button" aria-label="서식 빼기" className="grid size-11 place-items-center rounded-lg hover:bg-white" onClick={() => setReport(undefined)}><X size={17} /></button></p>
              : <label className="btn-line mt-2 cursor-pointer has-focus-visible:outline-2"><Upload size={17} />서식 업로드<input id="visit-report" type="file" accept={REPORT_TYPES} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const p = checkReport(f); if (p) setError(p); else { setReport(f); setError('') } }} /></label>}
            <p className="mt-1.5 text-[14px] text-ink-2">작성한 서식이 있으면 올려 주세요. 아래 내용을 적지 않아도 제출됩니다. 나중에 올려도 됩니다.</p></div>
          <label className="mt-6 block font-semibold">기업 면담 내용<textarea id="visit-interview" rows={3} className="field mt-1.5 font-normal" value={d.interview} onChange={(e) => set({ interview: e.target.value })} placeholder="학생 모두에게 공통으로 기록됩니다" /></label>
          <AnimatePresence initial={false}>
            {d.ids.map((id) => { const it = people.find((i) => i.id === id); if (!it) return null; const s = studentOf(it.studentId), e = entry(id); return (
              <motion.section key={id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 rounded-2xl bg-well p-4">
                <h3 className="flex items-center gap-2.5 text-lg font-bold"><Avatar student={s} size={34} />{s.name}</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">{([['work', report ? '근무 상황' : '근무 상황 (필수)'], ['adapt', '적응 현황'], ['note', '특이사항'], ['followup', '후속 조치']] as const).map(([k, label]) => <label key={k} className="text-[14px] font-semibold">{label}<textarea id={`${k}-${id}`} rows={2} className="field mt-1 font-normal" value={e[k]} onChange={(ev) => write(id, k, ev.target.value)} /></label>)}</div>
              </motion.section>
            ) })}
          </AnimatePresence>
          <div className="mt-6"><p className="font-semibold">방문 사진</p>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {photos.map((p, i) => <motion.span key={p.url} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative"><button type="button" className="block cursor-zoom-in" aria-label={`${p.name} 확대`} onClick={() => zoom(photos, i)}><img src={p.url} alt={p.name} className="h-24 w-32 rounded-xl object-cover" /></button><button type="button" aria-label={`${p.name} 삭제`} onClick={() => drop(p.url)} className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-ink text-white"><X size={15} /></button></motion.span>)}
              <label className="grid h-24 w-32 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-ink/25 text-[14px] text-ink-2 transition-colors hover:border-ink hover:text-ink has-focus-visible:outline-2"><input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => void attach(e.target)} /><span className="grid justify-items-center gap-1"><ImagePlus size={22} />사진 추가</span></label>
            </div>
            <p className="mt-2 text-[13px] text-ink-2">사진은 이 브라우저에만 저장됩니다.</p>
          </div>
        </motion.div>
      )}
      <div className="sticky bottom-0 mt-6 -mx-6 border-t border-line bg-white px-6 py-4 md:-mx-9 md:px-9">
        {error && <p role="alert" className="mb-3 rounded-xl bg-peony-soft px-3.5 py-2.5 text-rose">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="btn-line" onClick={onDone}>닫기</button><button className="btn-ink">기록 저장</button></div>
      </div>
    </form>
  )
}
