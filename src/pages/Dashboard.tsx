import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, ChevronDown, ChevronRight, Flag, RefreshCw, UsersRound } from 'lucide-react'
import pair from '../assets/pair.webp'
import school from '../assets/school.webp'
import { Avatar } from '../components/Avatar'
import { NoData } from '../components/NoData'
import { StatusList } from '../components/StatusList'
import { CountUp, Donut, IconTile, Progress, Sheet, Wave } from '../components/ui'
import type { Internship, VisitStudent } from '../data/types'
import { TODAY, active as everyActive, agreementOf, canSee, canSeeStudent, companies, companyOf, daysBetween, groupBy, internshipOf, internships as everyInternship, jobOf, returns, statusOf, studentOf, students, teacherName, uniq, visitsOf } from '../lib/derive'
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
  const { visits, me, data } = useStore()
  const own = me!.role === '교사'
  const [teacher, setTeacher] = useState('')
  const see = canSee(me!)
  const active = everyActive.filter(see), internships = everyInternship.filter(see)
  const [shown, setShown] = useState<{ title: string; list: Internship[] } | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const done = useMemo(() => new Set(active.filter((i) => visitsOf(i, visits).length).map((i) => i.id)), [visits, data, me])
  const total = students.filter((x) => canSeeStudent(me!, x.id)).length
  // 복교한 뒤 다시 실습하는 학생은 두 칸에 모두 들어가므로 따로 알려 준다.
  const working = new Set(active.map((i) => i.studentId))
  const again = new Set(internships.filter((i) => statusOf(i) === '복교' && working.has(i.studentId)).map((i) => i.studentId)).size
  const board = [...groupBy(active, (i) => i.companyId)].sort((a, b) => b[1].length - a[1].length)
  const waiting = active.filter((i) => !done.has(i.id))
  const stats = ([
    { s: '복교', icon: RefreshCw, tone: 'rose', wave: 'text-peony-soft' },
    { s: '실습 종료', icon: Flag, tone: 'lemon', wave: 'text-lemon-soft' },
    { s: '취업 전환', icon: BriefcaseBusiness, tone: 'olive', wave: 'text-olive-soft' },
  ] as const).map((x) => ({ ...x, list: internships.filter((i) => statusOf(i) === x.s) }))

  const mine = (list: Internship[]) => list.filter((i) => see(i) && (!teacher || i.visitTeacherId === teacher || i.teacherId === teacher))
  const reports = (f: (s: VisitStudent) => boolean) => visits.filter((v) => !own || v.teacherId === me!.name).flatMap((v) => v.students.filter(f).map((s) => internshipOf(s.internshipId)))
  const todo: { id: string; title: string; why: string; list: Internship[]; to?: (i: Internship) => string }[] = [
    ...(own ? [] : [{ id: 'read', title: '읽지 않은 보고서', why: '교사가 새로 제출했습니다', list: uniq(mine(reports((s) => !!s.submittedAt && !s.confirmedAt))), to: () => 'visits' }]),
    { id: 'end', title: '종료 확인 필요', why: '예정 종료일이 지났습니다', list: mine(active.filter((i) => i.plannedEnd < TODAY)) },
    { id: 'soon', title: '2주 안에 실습 종료', why: '취업 전환 여부를 확인하세요', list: mine(active.filter((i) => { const d = daysBetween(TODAY, i.plannedEnd); return d >= 0 && d <= 14 })) },
    { id: 'visit', title: '순회지도 전', why: '방문 기록이 아직 없습니다', list: mine(waiting), to: (i: Internship) => `visits--${i.studentId}` },
    { id: 'report', title: '보고서 미제출', why: own ? '서식 파일을 올려 주세요' : '방문은 마쳤고 제출만 남았습니다', list: uniq(mine(reports((s) => !s.submittedAt))), to: () => 'visits' },
    { id: 'doc', title: '복교 서류 누락', why: '받지 못한 서류가 있습니다', list: mine(returns.filter((r) => r.docs.some((d) => !d.done)).map((r) => internshipOf(r.internshipId))), to: (i: Internship) => `returns--${i.studentId}` },
    { id: 'agr', title: '협약서 없음', why: '아직 제출하지 않았습니다', list: mine(active.filter((i) => !agreementOf(i))), to: (i: Internship) => `agreements--${i.studentId}` },
  ].filter((t) => t.list.length)
  const visitors = uniq(active.map((i) => i.visitTeacherId)).sort()

  return (
    <>
      <div className="mx-auto max-w-[1312px] px-5 pt-6 md:px-9">
        <section className="card relative overflow-hidden px-6 py-5 max-md:pb-20 md:py-7">
          <img src={school} alt="" className="absolute right-0 bottom-0 w-[380px] max-w-none max-md:-right-10 md:w-[46%] md:max-w-[520px]" />
          <p className="relative text-ink-2">{me!.name} 선생님, 안녕하세요</p>
          <p className="relative mt-0.5 text-[clamp(20px,2.200vw,27px)] leading-snug font-bold tracking-tight">시선은 하나님에게로,<br />도전은 세계로!</p>
          <h1 className="sr-only">대시보드</h1>
        </section>
        {!data.bundles.length && <div className="mt-4 pb-8"><NoData /></div>}
        {data.bundles.length > 0 && <section className="mt-4 grid grid-cols-3 gap-3 md:gap-4 xl:grid-cols-[1.750fr_1fr_1fr_1fr]" aria-label="학생 현황">
          <motion.button type="button" whileHover={{ y: -4 }} whileTap={{ scale: 0.99 }} aria-haspopup="dialog" aria-label="현장실습생 명단 보기" onClick={() => setShown({ title: own ? '내 담당 현장실습생' : '지금 현장실습생', list: active })} className="card group relative col-span-3 flex min-h-[212px] flex-col justify-start overflow-hidden p-6 text-left transition-shadow hover:shadow-[0_10px_28px_#1b2d551f] xl:col-span-1">
            <ChevronRight size={22} className="absolute top-5 right-4 z-10 text-ink-2 transition-transform group-hover:translate-x-1" />
            <Wave className="text-dusk-soft" />
            <img src={pair} alt="" className="absolute right-3 bottom-0 w-[46%] max-w-[230px]" />
            <div className="relative flex items-center gap-3"><IconTile icon={UsersRound} size={44} /><span className="text-lg font-bold">{own ? '내 담당 현장실습생' : '지금 현장실습생'}</span></div>
            <p className="relative mt-3 text-[clamp(80px,9vw,104px)] leading-none"><span className="big"><CountUp value={new Set(active.map((i) => i.studentId)).size} /></span><span className="ml-1 text-2xl font-bold">명</span></p>
            <p className="relative mt-2 max-w-[48%] text-[14px] text-ink-2">{own ? '전체 담당 학생' : '전체 학생'} {total}명</p>
          </motion.button>
          {stats.map(({ s, list, icon, tone, wave }) => (
            <motion.button type="button" key={s} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} aria-haspopup="dialog" aria-label={`${s} 학생 명단 보기`} onClick={() => setShown({ title: s, list })} className="card group relative flex min-h-[150px] flex-col justify-start overflow-hidden p-4 text-left transition-shadow hover:shadow-[0_10px_28px_#1b2d551f] md:p-6">
              <ChevronRight size={20} className="absolute top-4 right-3 z-10 text-ink-2 transition-transform group-hover:translate-x-1 max-sm:hidden" />
              <Wave className={wave} />
              <div className="relative flex flex-wrap items-center gap-2.5"><IconTile icon={icon} tone={tone} size={40} /><span className="font-bold">{s}</span></div>
              <p className="relative mt-3"><span className="big text-4xl md:text-5xl"><CountUp value={new Set(list.map((i) => i.studentId)).size} /></span><span className="ml-0.5 font-bold">명</span></p>
              <p className="relative text-[13px] text-ink-2">{own ? '담당 학생 누적' : '학년도 누적'}{s === '복교' && again > 0 && <span className="block">{again}명은 다시 실습 중</span>}</p>
            </motion.button>
          ))}
        </section>}
      </div>

      {data.bundles.length > 0 && <div className="mx-auto grid max-w-[1312px] gap-4 px-5 py-4 md:px-9 xl:grid-cols-[1.15fr_1fr]">
        <section className="card p-5 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold tracking-tight">{own ? '내 업무' : '오늘 할 일'}</h2>
            {!own && <select id="dash-teacher" aria-label="담당교사" className="field !w-auto" value={teacher} onChange={(e) => setTeacher(e.target.value)}>
              <option value="">모든 교사</option>{visitors.map((t) => <option key={t} value={t}>{teacherName(t)}</option>)}
            </select>}
          </div>
          {todo.length === 0 && <p className="mt-4 rounded-2xl bg-well p-6">남은 일이 없습니다.</p>}
          <ul className="mt-4 border-t border-ink">
            {todo.map((t) => (
              <li key={t.id} className="border-b border-line">
                <button type="button" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)} className="group flex w-full items-center gap-4 py-3.5 text-left">
                  <span className={`big w-10 shrink-0 text-3xl ${t.id === 'end' ? 'text-rose' : ''}`}>{t.list.length}</span>
                  <span className="flex-1"><b className="block">{t.title}</b><span className="text-[14px] text-ink-2">{t.why}</span></span>
                  <ChevronDown size={20} className={`shrink-0 text-ink-2 transition-transform ${open === t.id ? 'rotate-180' : 'group-hover:translate-y-0.5'}`} />
                </button>
                {open === t.id && (
                  <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="grid gap-1 pb-4 pl-0 sm:grid-cols-2 sm:pl-14">
                    {t.list.map((i) => { const s = studentOf(i.studentId); return (
                      <a key={i.id} href={`#${t.to ? t.to(i) : `student-${s.id}--dashboard`}`} className="flex min-h-12 items-center gap-3 rounded-xl px-2 py-1 hover:bg-well"><Avatar student={s} size={36} /><span><b className="block leading-tight">{s.name}</b><span className="text-[13px] text-ink-2">{companyOf(i.companyId).name}</span></span></a>
                    ) })}
                  </motion.div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5 md:p-7">
          <div className="flex items-center justify-between"><h2 className="text-2xl font-bold tracking-tight">순회지도</h2><button type="button" onClick={() => go('visits')} className="flex min-h-11 items-center gap-1.5 font-semibold hover:underline">기록 보기<ArrowRight size={17} /></button></div>
          <div className="mt-4 flex items-center gap-6"><Donut value={active.length ? done.size / active.length : 0} /><p><b className="text-lg">대상 {active.length}명 가운데<br />{done.size}명 완료</b><span className="mt-1 block text-ink-2">남은 학생 {waiting.length}명</span></p></div>
          <ul className="mt-6 grid gap-5">
            {visitors.map((t) => { const all = active.filter((i) => i.visitTeacherId === t), d = all.filter((i) => done.has(i.id)).length; return (
              <li key={t}><div className="mb-1.5 flex justify-between gap-3"><span className="font-semibold">{teacherName(t)}</span><span className="num text-ink-2">{all.length}명 중 {d}명</span></div><Progress value={d / all.length} label={`${teacherName(t)} 선생님 ${all.length}명 중 ${d}명 완료`} /></li>
            ) })}
          </ul>
        </section>

        <section className="card p-5 md:p-7 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><h2 className="text-2xl font-bold tracking-tight">어디에서 누가 일하고 있나</h2><p className="flex items-center gap-2 text-[14px]"><span className="size-4 rounded-[5px] border-[3px] border-rose bg-white" />순회지도 전</p></div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {board.map(([id, list]) => (
              <li key={id} className="rounded-2xl bg-well p-4">
                <div className="flex items-baseline justify-between gap-2"><h3 className="font-bold">{companyOf(id).name}</h3><span className="num shrink-0 font-semibold">{list.length}명</span></div>
                <p className="text-[13px] text-ink-2">{uniq(list.map((i) => jobOf(i.jobId).name)).join(', ')}</p>
                <div className="mt-3 flex flex-wrap gap-2.5">{list.map((i) => <Face key={i.id} it={i} ring={!done.has(i.id)} />)}</div>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5 md:p-7 xl:col-span-2">
          <h2 className="text-2xl font-bold tracking-tight">기업 현황</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="num w-full text-left">
              <thead><tr className="border-b border-ink text-[14px]"><th className="py-2.5 pr-3 font-semibold">기업</th><th className="pr-3 font-semibold max-sm:hidden">참여 직무</th><th className="px-2 text-right font-semibold">실습 중</th><th className="px-2 text-right font-semibold">복교</th><th className="pl-2 text-right font-semibold">취업 전환</th></tr></thead>
              <tbody>
                {companies.filter((c) => !own || internships.some((i) => i.companyId === c.id)).map((c) => { const l = internships.filter((i) => i.companyId === c.id), n = (s: string) => l.filter((i) => statusOf(i) === s).length; return (
                  <tr key={c.id} className="border-b border-line"><td className="py-3 pr-3 font-semibold"><a className="hover:underline" href={`#companies--${encodeURIComponent(c.id)}`}>{c.name}</a></td><td className="pr-3 text-ink-2 max-sm:hidden">{uniq(l.map((i) => jobOf(i.jobId).category)).join(', ')}</td><td className="px-2 text-right font-semibold">{n('실습 중')}</td><td className="px-2 text-right">{n('복교')}</td><td className="pl-2 text-right">{n('취업 전환')}</td></tr>
                ) })}
              </tbody>
            </table>
          </div>
        </section>
      </div>}
      <Sheet side open={!!shown} onClose={() => setShown(null)} label={shown ? `${shown.title} 명단` : '명단'}>{shown && <StatusList title={shown.title} list={shown.list} onLeave={() => setShown(null)} />}</Sheet>
    </>
  )
}
