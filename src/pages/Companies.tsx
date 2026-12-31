import { useState } from 'react'
import { ArrowLeft, Building2, ChevronRight, MapPin, Phone } from 'lucide-react'
import { FileShelf, FileView } from '../components/Files'
import { NoData } from '../components/NoData'
import { StatusList } from '../components/StatusList'
import { Empty, IconTile, Sheet } from '../components/ui'
import type { Company, Internship } from '../data/types'
import { canSee, companies, internships, jobOf, statusOf, students, uniq } from '../lib/derive'
import { companyKey, type DocFile } from '../lib/docs'
import { go, useRoute } from '../lib/route'
import { useStore } from '../lib/store'

const people = (l: Internship[], s?: string) => new Set(l.filter((i) => !s || statusOf(i) === s).map((i) => i.studentId)).size
const order = ['실습 중', '실습 예정', '취업 전환', '실습 종료', '복교']

export default function Companies() {
  const { me, docs } = useStore()
  const [q, setQ] = useState('')
  const route = useRoute(), id = route.startsWith('companies--') ? route.slice(11) : ''
  const mine = internships.filter(canSee(me!))
  const all = companies.map((c) => ({ c, list: mine.filter((i) => i.companyId === c.id) })).filter((x) => x.list.length)
  const text = q.trim(), found = all.filter(({ c, list }) => !text || `${c.name} ${list.map((i) => `${jobOf(i.jobId).name} ${jobOf(i.jobId).category}`).join(' ')}`.includes(text))
  const at = all.find((x) => x.c.id === id)
  return (
    <div className="mx-auto max-w-[1312px] px-5 py-7 md:px-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">기업 <span className="num text-dusk">{all.length}</span></h1>
        {students.length > 0 && <input type="search" className="field sm:!w-72" aria-label="기업 찾기" placeholder="기업명, 직무" value={q} onChange={(e) => setQ(e.target.value)} />}
      </div>
      {!students.length ? <div className="mt-6"><NoData /></div> : <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {!found.length && <li className="md:col-span-2"><Empty title="찾는 기업이 없습니다" /></li>}
        {found.map(({ c, list }) => (
          <li key={c.id}>
            <a href={`#companies--${encodeURIComponent(c.id)}`} className="card group block h-full p-5 transition-shadow hover:shadow-[0_10px_28px_#1b2d551f] md:p-6">
              <span className="flex items-center gap-3"><IconTile icon={Building2} size={44} /><span className="min-w-0 flex-1"><b className="block text-lg">{c.name}</b><span className="text-[14px] text-ink-2">{uniq(list.map((i) => jobOf(i.jobId).category)).join(', ')}</span></span><ChevronRight size={20} className="shrink-0 text-ink-2 transition-transform group-hover:translate-x-1" /></span>
              <span className="num mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[14px]">{[['실습 중', people(list, '실습 중')], ['취업 전환', people(list, '취업 전환')], ['복교', people(list, '복교')], ['파일', docs[companyKey(c.id)]?.length ?? 0]].map(([k, n]) => <span key={k}><span className="text-ink-2">{k}</span> <b>{n}</b></span>)}</span>
            </a>
          </li>
        ))}
      </ul>}
      <Sheet side open={!!at} onClose={() => go('companies')} label={at ? `${at.c.name} 기업 상세` : '기업 상세'}>{at && <Detail key={at.c.id} c={at.c} list={at.list} />}</Sheet>
    </div>
  )
}

function Detail({ c, list }: { c: Company; list: Internship[] }) {
  const [file, setFile] = useState<DocFile | null>(null)
  if (file) return <><button type="button" autoFocus className="btn-line mt-5 ml-4 md:ml-9" onClick={() => setFile(null)}><ArrowLeft size={17} />기업으로</button><FileView title={`${c.name} 파일`} file={file} /></>
  return (
    <StatusList from="companies" title="학생" list={[...list].sort((a, b) => order.indexOf(statusOf(a)) - order.indexOf(statusOf(b)))} head={
      <div className="mb-9">
        <h2 className="pr-12 text-[28px] font-bold tracking-tight">{c.name}</h2>
        <p className="text-ink-2">{uniq(list.map((i) => jobOf(i.jobId).name)).join(', ')}</p>
        <ul className="num mt-4 grid gap-1.5">
          {c.address && <li className="flex items-center gap-2"><MapPin size={17} className="shrink-0 text-dusk" />{c.address}</li>}
          {(c.contact || c.phone) && <li className="flex items-center gap-2"><Phone size={17} className="shrink-0 text-dusk" />{[c.contact, c.phone].filter(Boolean).join(' ')}</li>}
        </ul>
        <h3 className="mt-7 mb-3 text-xl font-bold">기업 파일</h3>
        <FileShelf k={companyKey(c.id)} who={c.name} onOpen={setFile} />
      </div>} />
  )
}
