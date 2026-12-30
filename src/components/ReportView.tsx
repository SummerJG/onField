import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import type { Visit, VisitStudent } from '../data/types'
import { classOf, companyOf, fmt, internshipOf, jobOf, studentOf, teacherName } from '../lib/derive'
import { saveBlob } from '../lib/files'
import { previewReport, reportKey, type Preview } from '../lib/reports'
import { useStore } from '../lib/store'

/** 관리자가 열면 읽은 날짜가 남는다. */
export function ReportView({ visit, entry }: { visit: Visit; entry: VisitStudent }) {
  const { me, reports, photos, readReport, notify } = useStore()
  const file = reports[reportKey(visit.id, entry.internshipId)]
  const [view, setView] = useState<Preview>()
  const it = internshipOf(entry.internshipId), s = studentOf(it.studentId), room = classOf(s.classId)
  const unread = me!.role === '관리자' && !!entry.submittedAt && !entry.confirmedAt
  useEffect(() => { if (unread) readReport(visit.id, entry.internshipId) }, [unread])
  useEffect(() => {
    if (!file) return
    let on = true
    setView(undefined)
    previewReport(file).catch((): Preview => ({ none: '파일을 화면에 표시하지 못했습니다. 내려받아 확인해 주세요.' })).then((v) => { if (on) setView(v) })
    return () => { on = false }
  }, [file])
  const shots = photos.visit[visit.id] ?? []
  return (
    <article className="px-4 pt-6 pb-8 md:px-9">
      <div className="flex flex-wrap items-center gap-3 pr-14">
        <h2 className="text-xl font-bold tracking-tight">{s.name} 순회지도 보고서</h2>
        {file && <button type="button" className="btn-line px-3" onClick={() => void saveBlob(file.name, file.blob).catch(() => notify('파일을 내려받지 못했습니다.'))}><Download size={17} />내려받기</button>}
      </div>
      {file ? <div className="mt-4" aria-live="polite">
        <p className="mb-3 text-[14px] break-all text-ink-2">{file.name}</p>
        {!view ? <p className="py-10 text-center text-ink-2">보고서를 여는 중입니다</p>
          : 'images' in view ? <div className="grid gap-3">{view.images.map((u, i) => <img key={i} src={u} alt={`${file.name} ${i + 1}쪽`} className="w-full rounded-lg border border-line shadow-sm" />)}{!!view.more && <p className="text-ink-2">나머지 {view.more}쪽은 내려받아 확인해 주세요.</p>}</div>
          : 'text' in view ? <><p className="mb-2 text-[14px] text-ink-2">글만 표시합니다. 표와 서식은 내려받아 확인해 주세요.</p><div className="rounded-xl border border-line p-5 whitespace-pre-wrap">{view.text}</div></>
          : <p className="rounded-xl bg-lemon-soft p-4">{view.none}</p>}
      </div> : <>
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
