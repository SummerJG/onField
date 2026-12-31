import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { DownloadStudents } from '../components/DownloadStudents'
import { NoData } from '../components/NoData'
import { Empty, Sheet } from '../components/ui'
import type { Certificate, Student } from '../data/types'
import { canSeeStudent, certificates, certsOf, classOf, findStudent, fmt, groupBy, students, uniq } from '../lib/derive'
import { useRoute } from '../lib/route'
import { useStore } from '../lib/store'

const NONE = '자격증 없음'

export default function Certificates() {
  const { me, data } = useStore()
  const seed = useRoute().split('--')
  const [q, setQ] = useState(''), [pick, setPick] = useState('')
  const [edit, setEdit] = useState<{ student: Student; cert?: Certificate } | null>(null)
  // 학생 상세에서 넘어오면 그 학생만 보여 준다.
  useEffect(() => { if (seed[0] === 'certificates' && seed[1]) { setQ(findStudent(seed[1])?.name ?? ''); setPick('') } }, [seed[0], seed[1]])
  const all = useMemo(() => students.filter((s) => canSeeStudent(me!, s.id)).map((s) => ({ s, certs: certsOf(s.id) })), [data, me])
  const kinds = [...groupBy(all.flatMap((x) => x.certs), (c) => c.name)].map(([k, v]) => [k, v.length] as const).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'))
  const none = all.filter((x) => !x.certs.length).length
  // 고르고 있던 자격증이 수정이나 삭제로 없어지면 전체로 돌아간다.
  const now = pick === NONE ? (none ? NONE : '') : kinds.some(([k]) => k === pick) ? pick : ''
  const text = q.trim().toLowerCase()
  const found = all.filter(({ s, certs }) => (!now || (now === NONE ? !certs.length : certs.some((c) => c.name === now))) && (!text || [s.name, s.number, ...certs.map((c) => c.name)].some((x) => x.toLowerCase().includes(text))))
  const shown = data.bundles.filter((b) => found.some((x) => x.s.id === b.student.id))
  const chip = (label: string, value: string, n: number) => <button key={label} type="button" aria-pressed={now === value} onClick={() => setPick(value)} className={`btn shrink-0 px-3 whitespace-nowrap ${now === value ? 'bg-dusk text-white' : 'border border-line bg-white hover:bg-well'}`}>{label} <span className="num">{n}</span></button>

  if (!students.length) return <div className="mx-auto max-w-[1312px] px-5 py-7 md:px-9"><h1 className="mb-6 text-[32px] leading-tight font-bold tracking-tight">자격증</h1><NoData /></div>
  return (
    <div className="mx-auto max-w-[1312px] px-5 py-7 md:px-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">자격증</h1>
        <div className="flex flex-wrap gap-2 max-sm:w-full"><input type="search" className="field sm:!w-72" aria-label="자격증 학생 찾기" placeholder="이름, 학번, 자격증명" value={q} onChange={(e) => setQ(e.target.value)} /><DownloadStudents bundles={shown} /></div>
      </div>
      <div className="mt-6 flex gap-2 max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:pb-2 sm:flex-wrap" role="group" aria-label="자격증별 보기">{chip('전체 학생', '', all.length)}{kinds.map(([k, n]) => chip(k, k, n))}{none > 0 && chip(NONE, NONE, none)}</div>
      <p className="mt-5 font-semibold" aria-live="polite">{now || '전체'} <span className="num text-dusk">{found.length}명</span></p>
      <ul className="card mt-2 px-5 md:px-7">
        {!found.length && <li className="py-6"><Empty title="해당하는 학생이 없습니다" /></li>}
        {found.map(({ s, certs }) => { const c = classOf(s.classId); return (
          <li key={s.id} className="grid items-center gap-x-6 gap-y-3 border-b border-line py-4 last:border-0 lg:grid-cols-[1fr_2fr]">
            <a href={`#student-${s.id}--certificates`} className="group flex items-center gap-4 rounded-xl"><Avatar student={s} size={48} /><span><b className="group-hover:underline">{s.name}</b><span className="num block text-[14px] text-ink-2">{s.number} · {c.department} {c.room}반</span></span></a>
            <div className="flex flex-wrap items-center gap-2">
              {certs.map((x) => <button key={x.id} type="button" onClick={() => setEdit({ student: s, cert: x })} aria-label={`${s.name} ${x.name} 수정`} className={`flex min-h-11 items-center gap-2.5 rounded-xl px-3.5 py-1.5 text-left hover:brightness-97 ${x.name === now ? 'bg-dusk-soft' : 'bg-well'}`}><span><b className="block leading-tight font-semibold">{x.name}</b><span className="num text-[13px] text-ink-2">{x.date ? fmt(x.date) : '취득일 없음'}</span></span><Pencil size={15} className="shrink-0 text-ink-2" /></button>)}
              <button type="button" className="btn-line px-3" aria-label={`${s.name} 자격증 추가`} onClick={() => setEdit({ student: s })}><Plus size={17} />추가</button>
            </div>
          </li>
        ) })}
      </ul>
      <Sheet open={!!edit} onClose={() => setEdit(null)} label={edit?.cert ? '자격증 수정' : '자격증 추가'}>{edit && <CertForm key={edit.cert?.id ?? edit.student.id} {...edit} onDone={() => setEdit(null)} />}</Sheet>
    </div>
  )
}

function CertForm({ student, cert, onDone }: { student: Student; cert?: Certificate; onDone: () => void }) {
  const { setCerts, notify } = useStore()
  const [name, setName] = useState(cert?.name ?? ''), [date, setDate] = useState(cert?.date ?? '')
  const [error, setError] = useState(''), [asking, setAsking] = useState(false)
  const rest = certsOf(student.id).filter((c) => c.id !== cert?.id)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const n = name.trim().replace(/\s+/g, ' ')
    if (!n) return setError('자격증 이름을 적어 주세요.')
    // 엑셀에서는 쉼표로 자격증을 나누므로 이름에 쓸 수 없다.
    if (/[,;]/.test(n)) return setError('쉼표 없이 한 개씩 적어 주세요.')
    if (rest.some((c) => c.name === n)) return setError('이미 등록된 자격증입니다.')
    const next: Certificate = { id: `${student.id}/${n}`, studentId: student.id, name: n, date: date || undefined }
    setCerts(student.id, cert ? certsOf(student.id).map((c) => (c.id === cert.id ? next : c)) : [...rest, next])
    notify(`${student.name} 학생의 자격증을 ${cert ? '수정' : '추가'}했습니다.`)
    onDone()
  }
  return (
    <form onSubmit={submit} className="p-6 md:p-8">
      <h2 className="pr-12 text-2xl font-bold tracking-tight">자격증 {cert ? '수정' : '추가'}</h2>
      <p className="num mt-1 text-ink-2">{student.name} · {student.number}</p>
      <label className="mt-5 block font-semibold">자격증 이름<input id="cert-name" autoFocus autoComplete="off" list="cert-names" className="field mt-1 font-normal" placeholder="전산회계 1급" value={name} aria-invalid={!!error} aria-describedby="cert-error" onChange={(e) => { setName(e.target.value); setError('') }} /></label>
      <datalist id="cert-names">{uniq(certificates.map((c) => c.name)).sort((a, b) => a.localeCompare(b, 'ko')).map((n) => <option key={n} value={n} />)}</datalist>
      <p id="cert-error" role="alert" className="mt-1 min-h-6 text-rose">{error}</p>
      <label className="mt-1 block font-semibold">취득일 <span className="font-normal text-ink-2">(몰라도 됩니다)</span><input id="cert-date" type="date" className="field mt-1 font-normal" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <div className="mt-7 flex flex-wrap items-center justify-end gap-2">
        {cert && (asking
          ? <span className="mr-auto flex items-center gap-2"><button type="button" className="btn-line px-3 text-rose" onClick={() => { setCerts(student.id, rest); notify(`${student.name} 학생의 자격증을 삭제했습니다.`); onDone() }}>정말 삭제</button><button type="button" autoFocus className="btn-line px-3" onClick={() => setAsking(false)}>아니요</button></span>
          : <button type="button" className="btn-line mr-auto text-rose" onClick={() => setAsking(true)}>삭제</button>)}
        <button type="button" className="btn-line" onClick={onDone}>취소</button><button className="btn-ink">저장</button>
      </div>
    </form>
  )
}
