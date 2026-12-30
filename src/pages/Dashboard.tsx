import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { CountUp, Progress } from '../components/ui'
import { TODAY, companies, internships, returns } from '../data/demo'
import type { Internship } from '../data/types'
import { active, agreementOf, companyOf, cumulative, daysBetween, groupBy, internshipOf, jobOf, statusOf, studentOf, teacherName, uniq, visitsOf } from '../lib/derive'
import { go } from '../lib/route'
import { useStore } from '../lib/store'

const Face = ({ it, size = 40, ring }: { it: Internship; size?: number; ring?: boolean }) => {
  const s = studentOf(it.studentId)
  return (
    <motion.a href={`#student-${s.id}--dashboard`} whileHover={{ y: -3 }} whileTap={{ scale: 0.95 }} title={`${s.name}${ring ? ' · 순회지도 전' : ''}`} aria-label={`${s.name} 학생 상세${ring ? ', 순회지도 전' : ''}`} className="block rounded-[28%]">
      <Avatar student={s} size={size} ring={ring} />
    </motion.a>
  )
}

export default function Dashboard() {
  const { visits, me } = useStore()
  const [teacher, setTeacher] = useState(me!.role === '교사' ? me!.id : '')
  const [open, setOpen] = useState<string | null>(null)
  const done = useMemo(() => new Set(active.filter((i) => visitsOf(i, visits).length).map((i) => i.id)), [visits])
  const board = [...groupBy(active, (i) => i.companyId)].sort((a, b) => b[1].length - a[1].length)
  const waiting = active.filter((i) => !done.has(i.id))
  const stats = (['복교', '실습 종료', '취업 전환'] as const).map((s) => ({ s, ...cumulative(s) }))

  const mine = (list: Internship[]) => list.filter((i) => !teacher || i.visitTeacherId === teacher || i.teacherId === teacher)
  const unsent = visits.flatMap((v) => v.students.filter((s) => !s.submittedAt).map((s) => internshipOf(s.internshipId)))
  const todo = [
    { id: 'end', title: '종료 확인 필요', why: '예정 종료일이 지났습니다', list: mine(active.filter((i) => i.plannedEnd < TODAY)) },
    { id: 'soon', title: '2주 안에 실습 종료', why: '취업 전환 여부를 확인하세요', list: mine(active.filter((i) => { const d = daysBetween(TODAY, i.plannedEnd); return d >= 0 && d <= 14 })) },
    { id: 'visit', title: '순회지도 전', why: '방문 기록이 아직 없습니다', list: mine(waiting) },
    { id: 'report', title: '보고서 미제출', why: '방문은 마쳤고 제출만 남았습니다', list: uniq(mine(unsent)) },
    { id: 'doc', title: '복교 서류 누락', why: '받지 못한 서류가 있습니다', list: mine(returns.filter((r) => r.docs.some((d) => !d.done)).map((r) => internshipOf(r.internshipId))) },
    { id: 'agr', title: '협약서 없음', why: '아직 올린 파일이 없습니다', list: mine(active.filter((i) => !agreementOf(i))) },
  ].filter((t) => t.list.length)
  const visitors = uniq(active.map((i) => i.visitTeacherId)).sort()

  return (
    <>
      <section className="bg-sky px-5 py-8 md:px-9 md:py-10">
        <div className="mx-auto grid max-w-[1240px] gap-9 xl:grid-cols-[300px_1fr]">
          <div className="flex flex-col justify-between gap-7">
            <div>
              <h1 className="text-lg font-bold">지금 현장에 있는 학생</h1>
              <p className="text-[clamp(96px,13vw,152px)] leading-[0.95] font-extrabold tracking-[-0.05em]"><CountUp value={new Set(active.map((i) => i.studentId)).size} /><span className="ml-1 text-3xl tracking-normal">명</span></p>
            </div>
            <dl className="grid grid-cols-3 gap-4 border-t border-ink/25 pt-4">
              {stats.map(({ s, people }) => <div key={s}><dt className="text-[14px] font-medium">{s}</dt><dd className="text-3xl font-bold"><CountUp value={people} /></dd></div>)}
              <p className="col-span-3 text-[13px]">위 세 항목은 이번 학년도 누적 학생 수입니다.</p>
            </dl>
          </div>
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><h2 className="font-bold">어디에서 누가 일하고 있나</h2><p className="flex items-center gap-2 text-[14px]"><span className="size-4 rounded-[5px] border-[3px] border-flag bg-white" />순회지도 전</p></div>
            <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {board.map(([id, list], n) => (
                <motion.li key={id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: n * 0.04, duration: 0.35 }} className="rounded-2xl bg-white p-4">
                  <div className="flex items-baseline justify-between gap-2"><h3 className="font-bold">{companyOf(id).name}</h3><span className="num shrink-0 font-semibold">{list.length}명</span></div>
                  <p className="text-[13px] text-ink-2">{uniq(list.map((i) => jobOf(i.jobId).name)).join(', ')}</p>
                  <div className="mt-3 flex flex-wrap gap-2">{list.map((i) => <Face key={i.id} it={i} ring={!done.has(i.id)} />)}</div>
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1312px] gap-x-14 gap-y-12 px-5 py-10 md:px-9 xl:grid-cols-[1.15fr_1fr]">
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold tracking-tight">오늘 할 일</h2>
            <select id="dash-teacher" aria-label="담당교사" className="field !w-auto" value={teacher} onChange={(e) => setTeacher(e.target.value)}>
              <option value="">모든 교사</option>{visitors.map((t) => <option key={t} value={t}>{teacherName(t)}</option>)}
            </select>
          </div>
          {todo.length === 0 && <p className="mt-4 rounded-2xl bg-well p-6">남은 일이 없습니다.</p>}
          <ul className="mt-4 border-t border-ink">
            {todo.map((t) => (
              <li key={t.id} className="border-b border-line">
                <button type="button" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)} className="group flex w-full items-center gap-4 py-3.5 text-left">
                  <span className={`num w-10 shrink-0 text-3xl font-bold ${t.id === 'end' ? 'text-flag-deep' : ''}`}>{t.list.length}</span>
                  <span className="flex-1"><b className="block">{t.title}</b><span className="text-[14px] text-ink-2">{t.why}</span></span>
                  <ChevronDown size={20} className={`shrink-0 text-ink-2 transition-transform ${open === t.id ? 'rotate-180' : 'group-hover:translate-y-0.5'}`} />
                </button>
                {open === t.id && (
                  <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="grid gap-1 pb-4 pl-0 sm:grid-cols-2 sm:pl-14">
                    {t.list.map((i) => { const s = studentOf(i.studentId); return (
                      <a key={i.id} href={`#student-${s.id}--dashboard`} className="flex min-h-12 items-center gap-3 rounded-xl px-2 py-1 hover:bg-well"><Avatar student={s} size={36} /><span><b className="block leading-tight">{s.name}</b><span className="text-[13px] text-ink-2">{companyOf(i.companyId).name}</span></span></a>
                    ) })}
                  </motion.div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <div className="flex items-center justify-between"><h2 className="text-2xl font-bold tracking-tight">순회지도</h2><button type="button" onClick={() => go('visits')} className="flex min-h-11 items-center gap-1.5 font-semibold hover:underline">기록 보기<ArrowRight size={17} /></button></div>
          <p className="mt-3 flex items-baseline gap-2"><span className="text-5xl font-extrabold tracking-tight"><CountUp value={active.length ? Math.round((done.size / active.length) * 100) : 0} />%</span><span className="num text-ink-2">대상 {active.length}명 가운데 {done.size}명 완료</span></p>
          <ul className="mt-6 grid gap-5">
            {visitors.map((t) => { const all = active.filter((i) => i.visitTeacherId === t), d = all.filter((i) => done.has(i.id)).length; return (
              <li key={t}><div className="mb-1.5 flex justify-between gap-3"><span className="font-semibold">{teacherName(t)}</span><span className="num text-ink-2">{all.length}명 중 {d}명</span></div><Progress value={d / all.length} label={`${teacherName(t)} 선생님 ${all.length}명 중 ${d}명 완료`} /></li>
            ) })}
          </ul>
        </section>

        <section className="xl:col-span-2">
          <h2 className="text-2xl font-bold tracking-tight">기업 현황</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="num w-full text-left">
              <thead><tr className="border-b border-ink text-[14px]"><th className="py-2.5 pr-3 font-semibold">기업</th><th className="pr-3 font-semibold max-sm:hidden">참여 직무</th><th className="px-2 text-right font-semibold">실습 중</th><th className="px-2 text-right font-semibold">복교</th><th className="pl-2 text-right font-semibold">취업 전환</th></tr></thead>
              <tbody>
                {companies.map((c) => { const l = internships.filter((i) => i.companyId === c.id), n = (s: string) => l.filter((i) => statusOf(i) === s).length; return (
                  <tr key={c.id} className="border-b border-line"><td className="py-3 pr-3 font-semibold">{c.name}</td><td className="pr-3 text-ink-2 max-sm:hidden">{uniq(l.map((i) => jobOf(i.jobId).name)).join(', ')}</td><td className="px-2 text-right font-semibold">{n('실습 중')}</td><td className="px-2 text-right">{n('복교')}</td><td className="pl-2 text-right">{n('취업 전환')}</td></tr>
                ) })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  )
}
