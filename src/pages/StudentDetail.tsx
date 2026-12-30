import { motion } from 'motion/react'
import { Award, BriefcaseBusiness, Building2, Check, FileSignature, Flag, MapPin, MessageCircle, Undo2, type LucideIcon } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { Badge } from '../components/ui'
import { AGREEMENT_LABEL, TODAY, certificates, employments } from '../data/demo'
import type { Student } from '../data/types'
import { agreementOf, classOf, companyOf, daysBetween, fmt, internshipsOf, jobOf, returnOf, rows, statusOf, teacherName, visitsOf } from '../lib/derive'
import { useStore } from '../lib/store'

interface Event { date: string; icon: LucideIcon; title: string; text?: string; flag?: boolean }

export default function StudentDetail({ student }: { student: Student }) {
  const { visits, me } = useStore()
  const row = rows.find((r) => r.student.id === student.id)!
  const list = internshipsOf(student.id)
  const room = classOf(student.classId)
  const certs = certificates.filter((c) => c.studentId === student.id)
  const now = row.latest
  const canVisit = now && row.status === '실습 중' && (me!.role === '관리자' || now.visitTeacherId === me!.id || now.teacherId === me!.id)

  const events: Event[] = [
    ...list.flatMap((it): Event[] => {
      const c = companyOf(it.companyId).name, r = returnOf(it), s = statusOf(it)
      return [
        { date: it.start, icon: Building2, title: s === '실습 예정' ? `${c} 실습 시작 예정` : `${c} 실습 시작`, text: jobOf(it.jobId).name },
        ...(it.actualEnd ? [{ date: it.actualEnd, icon: Flag, title: `${c} 실습 종료`, text: `실제 출석 ${it.days}일` }] : []),
        ...visitsOf(it, visits).map((v) => { const e = v.students.find((x) => x.internshipId === it.id)!; return { date: v.date, icon: MapPin, title: `순회지도 · ${teacherName(v.teacherId)}`, text: [e.work, e.adapt].filter(Boolean).join(' ') } }),
        ...(r ? [{ date: r.date, icon: Undo2, title: `복교 · ${r.reason}`, text: r.detail, flag: true }, ...r.followups.map((f) => ({ date: f.date, icon: MessageCircle, title: `${f.kind} · ${f.state}`, text: f.text }))] : []),
      ]
    }),
    ...employments.filter((e) => e.studentId === student.id).map((e) => ({ date: e.date, icon: BriefcaseBusiness, title: `${companyOf(e.companyId).name} 취업`, text: e.internshipId ? '현장실습에서 취업으로 전환' : '일반 취업' })),
    ...certs.map((c) => ({ date: c.date, icon: Award, title: c.name, text: `${c.issuer} 자격 취득` })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  const ret = list.map(returnOf).find((r) => r && r.docs.some((d) => !d.done))

  return (
    <article>
      <header className="flex flex-wrap items-end gap-5 bg-sky px-6 pt-8 pb-6 md:px-10">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}><Avatar student={student} size={124} /></motion.div>
        <div className="min-w-0 flex-1 basis-52">
          <Badge status={row.status} />
          <h2 className="mt-1.5 text-[40px] leading-tight font-extrabold tracking-tight">{student.name}</h2>
          <p className="num font-medium">{student.number} · {room.department} {room.grade}학년 {room.room}반{student.special && ` · ${student.special}`}</p>
        </div>
        {canVisit && <a href={`#visits--${student.id}`} className="btn-ink"><MapPin size={18} />순회지도 기록</a>}
      </header>
      <div className="grid gap-10 px-6 py-8 md:grid-cols-[1fr_270px] md:px-10">
        <section>
          <h3 className="text-xl font-bold">지나온 기록</h3>
          {!events.length && <p className="mt-4 text-ink-2">아직 기록이 없습니다.</p>}
          <ol className="mt-5">
            {events.map((e, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + Math.min(i, 10) * 0.035 }} className="relative flex gap-4 pb-6">
                {i < events.length - 1 && <span className="absolute top-10 bottom-0 left-[19px] w-px bg-line" />}
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${e.flag ? 'bg-flag text-ink' : e.date > TODAY ? 'border border-line text-ink-2' : 'bg-sky-soft text-sky-deep'}`}><e.icon size={18} /></span>
                <div><p className="num text-[13px] text-ink-2">{fmt(e.date)}</p><p className="font-bold">{e.title}</p>{e.text && <p className="text-ink-2">{e.text}</p>}</div>
              </motion.li>
            ))}
          </ol>
        </section>
        <aside className="grid content-start gap-8 max-md:order-first">
          {now && (
            <section>
              <h3 className="border-b border-ink pb-2 font-bold">{row.status === '실습 중' ? '현재 실습' : '최근 실습'}</h3>
              <dl className="num mt-3 grid grid-cols-[76px_1fr] gap-y-2.5">
                {([['기업', companyOf(now.companyId).name], ['직무', jobOf(now.jobId).name], ['장소', companyOf(now.companyId).address], ['기간', `${fmt(now.start)} ~ ${fmt(now.actualEnd ?? returnOf(now)?.date ?? now.plannedEnd)}`], ['출석', `${now.days}일`], ['기업 담당', `${companyOf(now.companyId).contact} ${companyOf(now.companyId).phone}`], ['담당교사', teacherName(now.teacherId)], ['순회지도', teacherName(now.visitTeacherId)]] as const).map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-2">{k}</dt><dd className="font-medium">{v}</dd></div>)}
              </dl>
              {row.status === '실습 중' && <p className="num mt-4 rounded-xl bg-well px-3.5 py-2.5 font-semibold">{now.plannedEnd < TODAY ? `예정 종료일이 ${daysBetween(now.plannedEnd, TODAY)}일 지났습니다` : `종료까지 ${daysBetween(TODAY, now.plannedEnd)}일`}</p>}
            </section>
          )}
          {list.length > 0 && (
            <section>
              <h3 className="border-b border-ink pb-2 font-bold">{AGREEMENT_LABEL}</h3>
              <ul className="mt-3 grid gap-2.5">{list.map((it) => { const a = agreementOf(it); return <li key={it.id} className="flex gap-3"><FileSignature size={19} className={`mt-0.5 shrink-0 ${a ? 'text-sky-deep' : 'text-flag-deep'}`} /><span><b className="block font-semibold">{companyOf(it.companyId).name}</b><span className={`text-[14px] ${a ? 'text-ink-2' : 'font-semibold text-flag-deep'}`}>{a ? a.fileName : '아직 올리지 않음'}</span></span></li> })}</ul>
            </section>
          )}
          {ret && (
            <section>
              <h3 className="border-b border-ink pb-2 font-bold">복교 서류</h3>
              <ul className="mt-3 grid gap-2">{ret.docs.map((d) => <li key={d.name} className="flex items-center gap-2.5"><span className={`grid size-5 place-items-center rounded-md ${d.done ? 'bg-ink text-white' : 'border-2 border-flag'}`}>{d.done && <Check size={14} />}</span><span className="flex-1">{d.name}</span><span className={`text-[13px] ${d.done ? 'text-ink-2' : 'font-semibold text-flag-deep'}`}>{d.done ? '제출' : '미제출'}</span></li>)}</ul>
            </section>
          )}
        </aside>
      </div>
    </article>
  )
}
