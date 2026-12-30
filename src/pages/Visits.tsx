import { motion } from 'motion/react'
import { useState } from 'react'
import { Check, FileText, Plus, Upload } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { FieldPhoto, useLightbox } from '../components/Lightbox'
import { NoData } from '../components/NoData'
import { ReportView } from '../components/ReportView'
import { CountUp, Empty, Sheet } from '../components/ui'
import { active, companyOf, fmtShort, internshipOf, studentOf, students, teacherName, uniq, visitsOf } from '../lib/derive'
import { REPORT_TYPES, checkReport, reportKey } from '../lib/reports'
import { go, useRoute } from '../lib/route'
import { useStore } from '../lib/store'
import VisitForm from './VisitForm'

export default function Visits() {
  const { visits, photos, me, reports, submitReport, notify } = useStore()
  const zoom = useLightbox()
  const admin = me!.role === '관리자'
  const [reading, setReading] = useState<[string, string] | null>(null)
  const readVisit = visits.find((v) => v.id === reading?.[0]), readEntry = readVisit?.students.find((s) => s.internshipId === reading?.[1])
  const upload = (input: HTMLInputElement, visitId: string, internshipId: string, name: string) => {
    const f = input.files?.[0]
    input.value = ''
    if (!f) return
    const problem = checkReport(f)
    if (problem) return notify(problem)
    submitReport(visitId, internshipId, f)
    notify(`${name} 학생의 보고서를 제출했습니다.`)
  }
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
          {admin && <select id="visit-teacher" aria-label="방문 교사" className="field !w-auto" value={teacher} onChange={(e) => setTeacher(e.target.value)}><option value="">모든 교사</option>{uniq(active.map((i) => i.visitTeacherId)).sort().map((t) => <option key={t} value={t}>{teacherName(t)}</option>)}</select>}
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
        <p className="text-ink-2">{admin ? '교사가 올린 보고서를 읽을 수 있습니다. 열어 보면 읽음으로 표시됩니다.' : '작성한 보고서 서식을 올리면 관리자가 읽을 수 있습니다. PDF로 올리면 화면에서 바로 보입니다.'}</p>
        <ul className="mt-4 border-t border-ink">
          {!log.length && <li className="py-6 text-ink-2">아직 방문 기록이 없습니다.</li>}
          {log.map((v) => (
            <motion.li layout="position" key={v.id} className="grid gap-x-8 gap-y-4 border-b border-line py-6 lg:grid-cols-[210px_1fr]">
              <div><p className="num text-2xl font-bold tracking-tight">{fmtShort(v.date)}</p><p className="font-semibold">{companyOf(v.companyId).name}</p><p className="text-[14px] text-ink-2">{teacherName(v.teacherId)} · {v.method}</p></div>
              <div>
                {v.interview && <p className="max-w-[64ch]"><b className="mr-2">기업 면담</b>{v.interview}</p>}
                {photos.visit[v.id]?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{photos.visit[v.id].map((p, i) => <span key={p.url} className="w-40"><FieldPhoto photo={p} onOpen={() => zoom(photos.visit[v.id], i)} /></span>)}</div>}
                <ul className="mt-3 grid gap-2">
                  {v.students.map((e) => { const s = studentOf(internshipOf(e.internshipId).studentId); const own = v.teacherId === me!.name; return (
                    <li key={e.internshipId} className="flex flex-wrap items-center gap-3 rounded-2xl bg-well p-3">
                      <Avatar student={s} size={42} />
                      <div className="min-w-0 flex-1 basis-56"><a className="font-bold hover:underline" href={`#student-${s.id}--visits`}>{s.name}</a><p className="text-[14px] text-ink-2">{[e.work, e.adapt, e.note].filter(Boolean).join(' ')}</p>{e.followup && <p className="text-[14px]"><b>후속 조치</b> {e.followup}</p>}</div>
                      <div className="flex flex-wrap items-center gap-2">
                        {e.submittedAt ? <span className={`flex items-center gap-1 text-[14px] font-semibold ${e.confirmedAt ? 'text-ink-2' : 'text-rose'}`}>{e.confirmedAt && <Check size={15} />}{e.confirmedAt ? (admin ? '읽음' : '관리자가 읽음') : (admin ? '새 보고서' : '관리자 읽기 전')}</span> : !own && <span className="font-semibold text-rose">미제출</span>}
                        {e.submittedAt && <button type="button" className={admin && !e.confirmedAt ? 'btn-ink px-3' : 'btn-line px-3'} onClick={() => setReading([v.id, e.internshipId])}><FileText size={17} />보고서 읽기</button>}
                        {own && <label className={`btn cursor-pointer px-3 has-focus-visible:outline-2 ${e.submittedAt ? 'border border-line bg-white hover:bg-well' : 'bg-dusk text-white hover:brightness-95'}`}><Upload size={17} />{!e.submittedAt ? '서식 업로드' : reports[reportKey(v.id, e.internshipId)] ? '다시 올리기' : '서식 추가'}<input type="file" accept={REPORT_TYPES} className="sr-only" aria-label={`${s.name} 보고서 서식 업로드`} onChange={(ev) => upload(ev.target, v.id, e.internshipId, s.name)} /></label>}
                      </div>
                    </li>
                  ) })}
                </ul>
              </div>
            </motion.li>
          ))}
        </ul>
      </section>
      <Sheet open={!!readEntry} onClose={() => setReading(null)} label="순회지도 보고서">{readVisit && readEntry && <ReportView key={reading!.join()} visit={readVisit} entry={readEntry} />}</Sheet>
      <Sheet open={!!seed} onClose={() => go('visits')} label="방문 기록 작성"><VisitForm seed={seed === 'new' ? '' : seed} onDone={() => go('visits')} /></Sheet>
    </div>
  )
}
