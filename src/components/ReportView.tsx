import { useEffect, useState } from 'react'
import { Download, FileText } from 'lucide-react'
import type { Visit, VisitStudent } from '../data/types'
import { classOf, companyOf, fmt, internshipOf, jobOf, studentOf, teacherName } from '../lib/derive'
import { saveBlob } from '../lib/files'
import { previewReport, reportKey, type Preview } from '../lib/reports'
import { useStore } from '../lib/store'

/** 관리자가 열면 읽은 날짜가 남는다. */
export function ReportView({ visit, entry }: { visit: Visit; entry: VisitStudent }) {
  const { me, reports, readReport, notify } = useStore()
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
  const lines = [['기업 면담', visit.interview], ['근무 상황', entry.work], ['적응 현황', entry.adapt], ['특이사항', entry.note], ['후속 조치', entry.followup]].filter(([, v]) => v)
  return (
    <article className="p-6 md:p-9">
      <p className="font-semibold text-dusk">순회지도 보고서</p>
      <h2 className="pr-12 text-[28px] font-bold tracking-tight">{s.name}</h2>
      <p className="num text-ink-2">{s.number} · {room.department} {room.grade}학년 {room.room}반 · {companyOf(it.companyId).name} · {jobOf(it.jobId).name}</p>
      <p className="num mt-1 text-ink-2">{fmt(visit.date)} {visit.method} · {teacherName(visit.teacherId)} 교사{entry.submittedAt && ` · ${fmt(entry.submittedAt)} 제출`}</p>
      {lines.length > 0 && <dl className="mt-5 grid gap-3 border-t border-ink pt-4">{lines.map(([k, v]) => <div key={k} className="grid gap-x-4 sm:grid-cols-[90px_1fr]"><dt className="font-semibold">{k}</dt><dd className="text-ink-2">{v}</dd></div>)}</dl>}
      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-well p-4">
        <FileText size={22} className="shrink-0 text-dusk" />
        {file ? <><span className="min-w-0 flex-1 basis-40 font-semibold break-all">{file.name}</span><button type="button" className="btn-line" onClick={() => void saveBlob(file.name, file.blob).catch(() => notify('파일을 내려받지 못했습니다.'))}><Download size={17} />내려받기</button></>
          : <span className="text-ink-2">첨부된 서식 파일이 없습니다. 위에 적힌 방문 기록만 있습니다.</span>}
      </div>
      {file && <div className="mt-4" aria-live="polite">
        {!view ? <p className="py-10 text-center text-ink-2">보고서를 여는 중입니다</p>
          : 'images' in view ? <div className="grid gap-3">{view.images.map((u, i) => <img key={i} src={u} alt={`${file.name} ${i + 1}쪽`} className="w-full rounded-xl border border-line" />)}{!!view.more && <p className="text-ink-2">나머지 {view.more}쪽은 내려받아 확인해 주세요.</p>}</div>
          : 'text' in view ? <><p className="mb-2 text-[14px] text-ink-2">글만 표시합니다. 표와 서식은 내려받아 확인해 주세요.</p><div className="rounded-xl border border-line p-5 whitespace-pre-wrap">{view.text}</div></>
          : <p className="rounded-xl bg-lemon-soft p-4">{view.none}</p>}
      </div>}
    </article>
  )
}
