import { useEffect } from 'react'
import type { Visit, VisitStudent } from '../data/types'
import { classOf, companyOf, fmt, internshipOf, jobOf, studentOf, teacherName } from '../lib/derive'
import { reportKey } from '../lib/reports'
import { useStore } from '../lib/store'
import { DownloadFile, FileBody } from './Files'

/** 관리자가 열면 읽은 날짜가 남는다. */
export function ReportView({ visit, entry }: { visit: Visit; entry: VisitStudent }) {
  const { me, reports, photos, readReport } = useStore()
  const file = reports[reportKey(visit.id, entry.internshipId)]
  const it = internshipOf(entry.internshipId), s = studentOf(it.studentId), room = classOf(s.classId)
  const unread = me!.role === '관리자' && !!entry.submittedAt && !entry.confirmedAt
  useEffect(() => { if (unread) readReport(visit.id, entry.internshipId) }, [unread])
  const shots = photos.visit[visit.id] ?? []
  return (
    <article className="px-4 pt-6 pb-8 md:px-9">
      <div className="flex flex-wrap items-center gap-3 pr-14">
        <h2 className="text-xl font-bold tracking-tight">{s.name} 순회지도 보고서</h2>
        {file && <DownloadFile file={file} />}
      </div>
      {file ? <FileBody file={file} /> : <>
        <p className="mt-1 mb-4 text-[14px] text-ink-2">올린 파일이 없어 방문 기록으로 서식을 채웠습니다.</p>
        <div className="rounded-lg border border-line px-4 py-8 shadow-sm sm:px-10 sm:py-12">
          <h3 className="mb-6 text-center text-xl font-bold sm:text-2xl">현장실습 순회지도 결과 보고서</h3>
          <Form pairs={[['학생', s.name], ['학번', s.number], ['학과·반', `${room.department} ${room.room}반`], ['실습 기업', companyOf(it.companyId).name], ['직무', jobOf(it.jobId).name], ['방문일', fmt(visit.date)], ['방문 교사', teacherName(visit.teacherId)], ['지도 방식', visit.method]]} />
          <Form tall pairs={[['근무 상황', entry.work], ['적응 현황', entry.adapt], ['기업 면담', visit.interview], ...(entry.note ? [['특이사항', entry.note] as [string, string]] : []), ['후속 조치', entry.followup]]} />
          {shots.length > 0 && <><h3 className="mt-10 mb-4 text-center text-xl font-bold">순회지도 현장 사진</h3><div className="grid gap-3 sm:grid-cols-2">{shots.map((p) => <img key={p.url} src={p.url} alt={p.name} className="aspect-[4/3] w-full border border-ink object-cover" />)}</div></>}
        </div>
      </>}
    </article>
  )
}

const Form = ({ pairs, tall }: { pairs: [string, string][]; tall?: boolean }) => (
  <dl className={`grid border-t border-l border-ink ${tall ? '-mt-px' : 'sm:grid-cols-2'}`}>{pairs.map(([k, v]) => <div key={k} className={`grid grid-cols-[92px_1fr] border-r border-b border-ink ${tall ? 'min-h-24' : ''}`}><dt className="border-r border-ink bg-dusk-soft px-3 py-2.5 font-semibold">{k}</dt><dd className="num px-3 py-2.5">{v}</dd></div>)}</dl>
)
