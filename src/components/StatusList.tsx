import { useState, type ReactNode } from 'react'
import { ArrowLeft, ChevronRight, FileText, MapPin } from 'lucide-react'
import type { Internship } from '../data/types'
import { classOf, companyOf, employments, fmt, jobOf, returnOf, statusOf, studentOf, teacherName, visitsOf } from '../lib/derive'
import { useStore } from '../lib/store'
import { Avatar } from './Avatar'
import { ReportView } from './ReportView'
import { Badge, Empty } from './ui'

const moment = (it: Internship) => {
  const r = returnOf(it), e = employments.find((x) => x.internshipId === it.id)
  if (r) return `${fmt(r.date)} 복교 · ${r.reason}`
  if (e) return `${fmt(e.date)} 취업${e.type && ` · ${e.type}`}`
  return statusOf(it) === '실습 종료' ? `${fmt(it.actualEnd!)} 종료` : `${fmt(it.start)} ~ ${fmt(it.plannedEnd)}`
}

/** 대시보드 칸을 눌렀을 때 나오는 학생 명단. 순회지도 결과와 보고서까지 이어진다. */
export function StatusList({ title, list, onLeave, from = 'dashboard', head }: { title: string; list: Internship[]; onLeave?: () => void; from?: string; head?: ReactNode }) {
  const { visits } = useStore()
  const [reading, setReading] = useState<[string, string] | null>(null)
  const visit = visits.find((v) => v.id === reading?.[0]), entry = visit?.students.find((s) => s.internshipId === reading?.[1])
  if (visit && entry) return (
    <div>
      <button type="button" autoFocus className="btn-line mt-5 ml-6 md:ml-9" onClick={() => setReading(null)}><ArrowLeft size={17} />명단으로</button>
      <ReportView visit={visit} entry={entry} />
    </div>
  )
  return (
    <div className="p-6 md:p-9">
      {head}
      <h2 className="pr-12 text-[28px] font-bold tracking-tight">{title} <span className="num text-dusk">{new Set(list.map((i) => i.studentId)).size}명</span></h2>
      <p className="text-ink-2">이름을 누르면 학생 상세, 보고서 읽기를 누르면 순회지도 서식이 열립니다.</p>
      {!list.length && <div className="mt-6"><Empty title="해당하는 학생이 없습니다" /></div>}
      <ul className="mt-6 grid gap-3">
        {list.map((it) => { const s = studentOf(it.studentId), c = classOf(s.classId), log = visitsOf(it, visits).sort((a, b) => b.date.localeCompare(a.date)); return (
          <li key={it.id} className="rounded-2xl border border-line p-4">
            <a href={`#student-${s.id}--${from}`} onClick={onLeave} className="group flex items-center gap-4 rounded-xl">
              <Avatar student={s} size={56} />
              <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><b className="text-lg group-hover:underline">{s.name}</b><Badge status={statusOf(it)} /></span><span className="num block text-[14px] text-ink-2">{s.number} · {c.department} {c.room}반</span><span className="num block text-[14px]">{companyOf(it.companyId).name} · {jobOf(it.jobId).name} · {moment(it)}</span></span>
              <ChevronRight size={20} className="shrink-0 text-ink-2" />
            </a>
            <div className="mt-3 grid gap-2">
              {!log.length && <p className="flex items-center gap-2 rounded-xl bg-well px-3.5 py-2.5 text-[14px] text-ink-2"><MapPin size={16} />아직 순회지도 기록이 없습니다</p>}
              {log.map((v) => { const e = v.students.find((x) => x.internshipId === it.id)!; return (
                <div key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-well px-3.5 py-2.5">
                  <div className="min-w-0 flex-1 basis-60"><p className="num font-semibold">{fmt(v.date)} 순회지도 · {teacherName(v.teacherId)}</p><p className="text-[14px] text-ink-2">{[e.work, e.adapt].filter(Boolean).join(' ') || '내용은 보고서에 있습니다.'}</p></div>
                  {e.submittedAt ? <button type="button" className="btn-line px-3" aria-label={`${s.name} 보고서 읽기`} onClick={() => setReading([v.id, it.id])}><FileText size={17} />보고서 읽기</button> : <span className="font-semibold text-rose">보고서 미제출</span>}
                </div>
              ) })}
            </div>
          </li>
        ) })}
      </ul>
    </div>
  )
}
