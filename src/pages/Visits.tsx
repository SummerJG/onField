import { motion } from 'motion/react'
import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { FieldPhoto, useLightbox } from '../components/Lightbox'
import { NoData } from '../components/NoData'
import { CountUp, Empty, Sheet } from '../components/ui'
import { active, companyOf, fmtShort, internshipOf, studentOf, students, teacherName, uniq, visitsOf } from '../lib/derive'
import { go, useRoute } from '../lib/route'
import { useStore } from '../lib/store'
import VisitForm from './VisitForm'

export default function Visits() {
  const { visits, photos, me, setReport, notify } = useStore()
  const zoom = useLightbox()
  const route = useRoute()
  const seed = route.startsWith('visits--') ? route.slice(8) : ''
  const [teacher, setTeacher] = useState(me!.role === '교사' ? me!.name : '')
  const target = active.filter((i) => !teacher || i.visitTeacherId === teacher)
  const waiting = target.filter((i) => !visitsOf(i, visits).length)
  const log = visits.filter((v) => !teacher || v.teacherId === teacher).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
  const unsent = log.flatMap((v) => v.students).filter((s) => !s.submittedAt).length

  if (!students.length) return <div className="mx-auto max-w-[1312px] px-5 py-7 md:px-9"><h1 className="mb-6 text-[32px] leading-tight font-bold tracking-tight">순회지도</h1><NoData /></div>
  return (
    <div className="mx-auto max-w-[1312px] px-5 py-7 md:px-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">순회지도</h1>
        <div className="flex flex-wrap gap-2">
          <select id="visit-teacher" aria-label="방문 교사" className="field !w-auto" value={teacher} onChange={(e) => setTeacher(e.target.value)}><option value="">모든 교사</option>{uniq([...active.map((i) => i.visitTeacherId), ...(teacher ? [teacher] : [])]).sort().map((t) => <option key={t} value={t}>{teacherName(t)}</option>)}</select>
          <button type="button" className="btn-ink" onClick={() => go('visits--new')}><Plus size={18} />방문 기록 작성</button>
        </div>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-y-5 card px-6 py-6 sm:grid-cols-4">
        {[['지도 대상', target.length], ['지도 완료', target.length - waiting.length], ['지도 전', waiting.length], ['보고서 미제출', unsent]].map(([k, v]) => <div key={k}><dt className="font-medium">{k}</dt><dd className="big text-5xl text-dusk"><CountUp value={v as number} /></dd></div>)}
      </dl>
      <section className="card mt-4 p-5 md:p-7">
        <h2 className="text-xl font-bold">아직 방문하지 않은 학생</h2>
        {waiting.length ? (
          <ul className="mt-4 grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
            {waiting.map((i) => { const s = studentOf(i.studentId); const ok = me!.role === '관리자' || [i.visitTeacherId, i.teacherId].includes(me!.name); return (
              <li key={i.id} className="flex items-center gap-3 border-b border-line py-3"><Avatar student={s} size={48} ring /><div className="min-w-0 flex-1"><a className="font-bold hover:underline" href={`#student-${s.id}--visits`}>{s.name}</a><p className="text-[14px] text-ink-2">{companyOf(i.companyId).name} · {teacherName(i.visitTeacherId)}</p></div>{ok && <button type="button" className="btn-line shrink-0 px-3" onClick={() => go(`visits--${s.id}`)}>기록</button>}</li>
            ) })}
          </ul>
        ) : <div className="mt-4"><Empty title="모든 학생의 순회지도를 마쳤습니다" /></div>}
      </section>
      <section className="card mt-4 p-5 md:p-7">
        <h2 className="text-xl font-bold">방문 기록</h2>
        <ul className="mt-4 border-t border-ink">
          {!log.length && <li className="py-6 text-ink-2">아직 방문 기록이 없습니다.</li>}
          {log.map((v) => (
            <motion.li layout="position" key={v.id} className="grid gap-x-8 gap-y-4 border-b border-line py-6 lg:grid-cols-[210px_1fr]">
              <div><p className="num text-2xl font-bold tracking-tight">{fmtShort(v.date)}</p><p className="font-semibold">{companyOf(v.companyId).name}</p><p className="text-[14px] text-ink-2">{teacherName(v.teacherId)} · {v.method}</p></div>
              <div>
                {v.interview && <p className="max-w-[64ch]"><b className="mr-2">기업 면담</b>{v.interview}</p>}
                {photos.visit[v.id]?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{photos.visit[v.id].map((p, i) => <span key={p.url} className="w-40"><FieldPhoto photo={p} onOpen={() => zoom(photos.visit[v.id], i)} /></span>)}</div>}
                <ul className="mt-3 grid gap-2">
                  {v.students.map((e) => { const s = studentOf(internshipOf(e.internshipId).studentId); const own = me!.role === '관리자' || v.teacherId === me!.name; return (
                    <li key={e.internshipId} className="flex flex-wrap items-center gap-3 rounded-2xl bg-well p-3">
                      <Avatar student={s} size={42} />
                      <div className="min-w-0 flex-1 basis-56"><a className="font-bold hover:underline" href={`#student-${s.id}--visits`}>{s.name}</a><p className="text-[14px] text-ink-2">{[e.work, e.adapt, e.note].filter(Boolean).join(' ')}</p>{e.followup && <p className="text-[14px]"><b>후속 조치</b> {e.followup}</p>}</div>
                      {e.confirmedAt ? <span className="flex items-center gap-1.5 font-semibold text-dusk"><Check size={17} />확인 완료</span>
                        : e.submittedAt ? (me!.role === '관리자' ? <button type="button" className="btn-line px-3" onClick={() => { setReport(v.id, e.internshipId, 'confirm'); notify(`${s.name} 학생 보고서를 확인했습니다.`) }}>보고서 확인</button> : <span className="font-semibold text-ink-2">제출함 · 확인 전</span>)
                        : own ? <button type="button" className="btn bg-peony-soft text-rose hover:bg-peony hover:text-plum" onClick={() => { setReport(v.id, e.internshipId, 'submit'); notify(`${s.name} 학생 보고서를 제출 처리했습니다.`) }}>제출 처리</button> : <span className="font-semibold text-rose">미제출</span>}
                    </li>
                  ) })}
                </ul>
              </div>
            </motion.li>
          ))}
        </ul>
      </section>
      <Sheet open={!!seed} onClose={() => go('visits')} label="방문 기록 작성"><VisitForm seed={seed === 'new' ? '' : seed} onDone={() => go('visits')} /></Sheet>
    </div>
  )
}
