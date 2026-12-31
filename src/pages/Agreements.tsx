import { useEffect, useState } from 'react'
import { Eye, FileText } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { DownloadFile, FileShelf, FileView } from '../components/Files'
import { NoData } from '../components/NoData'
import { Badge, Empty, IconTile, Sheet } from '../components/ui'
import { agreementOf, canSee, companyOf, findStudent, fmt, internships, jobOf, statusOf, studentOf, students } from '../lib/derive'
import { agreementKey, sampleAgreement, type DocFile } from '../lib/docs'
import { useRoute } from '../lib/route'
import { useStore } from '../lib/store'

const kinds = ['전체', '파일 있음', '파일 없음', '미제출'] as const
const note = { '파일 있음': '제출', '파일 없음': '제출, 파일 없음', 미제출: '미제출' }

export default function Agreements() {
  const { me, docs } = useStore()
  const seed = useRoute().split('--')
  const [q, setQ] = useState(''), [kind, setKind] = useState<(typeof kinds)[number]>('전체')
  const [open, setOpen] = useState<{ title: string; file: DocFile } | null>(null)
  const [sample, setSample] = useState<DocFile>()
  useEffect(() => { void sampleAgreement().then(setSample, () => undefined) }, [])
  useEffect(() => { if (seed[0] === 'agreements' && seed[1]) { setQ(findStudent(seed[1])?.name ?? ''); setKind('전체') } }, [seed[0], seed[1]])
  const all = internships.filter(canSee(me!)).map((it) => ({ it, s: studentOf(it.studentId), state: docs[agreementKey(it.id)]?.length ? '파일 있음' as const : agreementOf(it) ? '파일 없음' as const : '미제출' as const }))
    .sort((a, b) => ['파일 있음', '미제출', '파일 없음'].indexOf(a.state) - ['파일 있음', '미제출', '파일 없음'].indexOf(b.state) || a.s.number.localeCompare(b.s.number))
  const text = q.trim(), found = all.filter((x) => (kind === '전체' || x.state === kind) && (!text || `${x.s.name} ${x.s.number} ${companyOf(x.it.companyId).name}`.includes(text)))
  return (
    <div className="mx-auto max-w-[1312px] px-5 py-7 md:px-9">
      <h1 className="text-[32px] leading-tight font-bold tracking-tight">협약서</h1>
      <section className="card mt-6 flex flex-wrap items-center gap-4 p-5 md:p-6">
        <IconTile icon={FileText} tone="lemon" size={48} />
        <div className="min-w-0 flex-1 basis-56"><h2 className="text-lg font-bold">채용협약서 예시</h2><p className="text-[14px] text-ink-2">시연용으로 만든 서식입니다. 공식 서식이 아닙니다.</p></div>
        {sample && <div className="flex flex-wrap gap-2"><button type="button" className="btn-ink" onClick={() => setOpen({ title: '채용협약서 예시', file: sample })}><Eye size={17} />열람</button><DownloadFile file={sample} /></div>}
      </section>
      {!students.length ? <div className="mt-4"><NoData /></div> : <>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="제출 상태">{kinds.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`btn px-3 ${kind === k ? 'bg-dusk text-white' : 'border border-line bg-white hover:bg-well'}`}>{k} <span className="num">{k === '전체' ? all.length : all.filter((x) => x.state === k).length}</span></button>)}</div>
          <input type="search" className="field sm:!w-72" aria-label="협약서 학생 찾기" placeholder="이름, 학번, 기업명" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <ul className="card mt-4 px-5 md:px-7">
          {!found.length && <li className="py-6"><Empty title="해당하는 학생이 없습니다" /></li>}
          {found.map(({ it, s, state }) => (
            <li key={it.id} className="grid items-center gap-x-6 gap-y-3 border-b border-line py-4 last:border-0 lg:grid-cols-[1fr_1.150fr]">
              <a href={`#student-${s.id}--agreements`} className="group flex items-center gap-4 rounded-xl">
                <Avatar student={s} size={48} />
                <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><b className="group-hover:underline">{s.name}</b><Badge status={statusOf(it)} /></span><span className="num block text-[14px] text-ink-2">{s.number} · {companyOf(it.companyId).name} · {jobOf(it.jobId).name}</span><span className="num block text-[14px] text-ink-2">{fmt(it.start)} 시작</span></span>
              </a>
              <div className="grid gap-2 sm:grid-cols-[130px_1fr] sm:items-center"><p className={`text-[14px] font-semibold ${state === '미제출' ? 'text-rose' : state === '파일 있음' ? 'text-dusk' : 'text-ink-2'}`}>{note[state]}</p><FileShelf k={agreementKey(it.id)} who={`${s.name} 협약서`} onOpen={(file) => setOpen({ title: `${s.name} 협약서`, file })} /></div>
            </li>
          ))}
        </ul>
      </>}
      <Sheet open={!!open} onClose={() => setOpen(null)} label="협약서">{open && <FileView title={open.title} file={open.file} />}</Sheet>
    </div>
  )
}
