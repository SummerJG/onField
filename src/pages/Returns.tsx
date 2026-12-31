import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { FileShelf, FileView } from '../components/Files'
import { NoData } from '../components/NoData'
import { Badge, CountUp, Empty, Sheet } from '../components/ui'
import { active, canSee, classOf, companyOf, findStudent, fmt, internshipOf, jobOf, returns, studentOf, students, teacherName } from '../lib/derive'
import { returnKey, type DocFile } from '../lib/docs'
import { useRoute } from '../lib/route'
import { useStore } from '../lib/store'

export default function Returns() {
  const { me } = useStore()
  const seed = useRoute().split('--')
  const [q, setQ] = useState(''), [only, setOnly] = useState(false)
  const [open, setOpen] = useState<{ title: string; file: DocFile } | null>(null)
  // 대시보드의 할 일에서 넘어오면 그 학생만 보여 준다.
  useEffect(() => { if (seed[0] === 'returns' && seed[1]) setQ(findStudent(seed[1])?.name ?? '') }, [seed[0], seed[1]])
  const all = returns.map((r) => ({ r, it: internshipOf(r.internshipId) })).filter((x) => canSee(me!)(x.it)).map((x) => ({ ...x, s: studentOf(x.it.studentId), left: x.r.docs.filter((d) => !d.done).length })).sort((a, b) => b.r.date.localeCompare(a.r.date))
  const text = q.trim(), found = all.filter((x) => (!only || x.left) && (!text || `${x.s.name} ${x.s.number} ${companyOf(x.it.companyId).name}`.includes(text)))
  const lacking = all.filter((x) => x.left).length
  return (
    <div className="mx-auto max-w-[1312px] px-5 py-7 md:px-9">
      <h1 className="text-[32px] leading-tight font-bold tracking-tight">복교</h1>
      {!students.length ? <div className="mt-6"><NoData /></div> : <>
        <dl className="card mt-6 grid grid-cols-3 px-6 py-6">{[['복교', all.length], ['서류 완료', all.length - lacking], ['서류 누락', lacking]].map(([k, v]) => <div key={k}><dt className="font-medium">{k}</dt><dd className="big text-5xl text-dusk"><CountUp value={v as number} /></dd></div>)}</dl>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2"><input type="search" className="field sm:!w-72" aria-label="복교 학생 찾기" placeholder="이름, 학번, 기업명" value={q} onChange={(e) => setQ(e.target.value)} /><label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold"><input type="checkbox" className="size-5 accent-dusk" checked={only} onChange={(e) => setOnly(e.target.checked)} />서류 누락만 보기</label></div>
        <ul className="mt-4 grid items-start gap-4 xl:grid-cols-2">
          {!found.length && <li className="xl:col-span-2"><Empty title="해당하는 학생이 없습니다" /></li>}
          {found.map(({ r, it, s }) => { const c = classOf(s.classId), again = active.some((i) => i.studentId === s.id); return (
            <li key={r.id} className="card p-5 md:p-6">
              <a href={`#student-${s.id}--returns`} className="group flex items-center gap-4 rounded-xl">
                <Avatar student={s} size={56} />
                <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><b className="text-lg group-hover:underline">{s.name}</b><Badge status="복교" />{again && <Badge status="실습 중" />}</span><span className="num block text-[14px] text-ink-2">{s.number} · {c.department} {c.room}반</span></span>
              </a>
              <dl className="num mt-4 grid grid-cols-[76px_1fr] gap-y-1.5">{[['복교일', fmt(r.date)], ['실습 기업', `${companyOf(it.companyId).name} · ${jobOf(it.jobId).name}`], ['사유', r.reason], ['내용', r.detail], ['담당교사', teacherName(r.teacherId)]].filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-2">{k}</dt><dd>{v}</dd></div>)}</dl>
              <h2 className="mt-5 border-b border-ink pb-2 font-bold">복교 서류</h2>
              <ul>{r.docs.map((d) => (
                <li key={d.name} className="grid gap-x-4 gap-y-2 border-b border-line py-3 sm:grid-cols-[170px_1fr]">
                  <p className="flex items-center gap-2.5 self-start sm:min-h-11"><span className={`grid size-5 shrink-0 place-items-center rounded-md ${d.done ? 'bg-ink text-white' : 'border-2 border-rose'}`}>{d.done && <Check size={14} />}</span><span><b className="block leading-tight font-semibold">{d.name}</b><span className={`text-[13px] ${d.done ? 'text-ink-2' : 'font-semibold text-rose'}`}>{d.done ? '제출' : '미제출'}</span></span></p>
                  <FileShelf k={returnKey(it.id, d.name)} who={`${s.name} ${d.name}`} onOpen={(file) => setOpen({ title: `${s.name} ${d.name}`, file })} />
                </li>
              ))}</ul>
            </li>
          ) })}
        </ul>
      </>}
      <Sheet open={!!open} onClose={() => setOpen(null)} label="복교 서류">{open && <FileView title={open.title} file={open.file} />}</Sheet>
    </div>
  )
}
