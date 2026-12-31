import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { LayoutGrid, List, Search, SlidersHorizontal } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { DownloadStudents } from '../components/DownloadStudents'
import { NoData } from '../components/NoData'
import { Badge, Empty } from '../components/ui'
import { useStore } from '../lib/store'
import { canSeeStudent, certsOf, classOf, companyOf, groupBy, jobOf, rows, teacherName, uniq, type Row } from '../lib/derive'

const room = (r: Row) => `${classOf(r.student.classId).room}반`
const company = (r: Row) => (r.latest ? companyOf(r.latest.companyId).name : '')
const job = (r: Row) => (r.latest ? jobOf(r.latest.jobId).category : '')
const teacher = (r: Row) => (r.latest ? teacherName(r.latest.teacherId) : '')
const views: Record<string, (r: Row) => string> = { 전체: () => '', 반별: room, 기업별: company, 직무별: job, 담당교사별: teacher }
/** 자격증처럼 값이 여러 개일 수 있는 항목은 하나라도 맞으면 보여 준다. */
const filters: [string, (r: Row) => string | string[]][] = [
  ['학년도', (r) => String(r.student.year)], ['학과', (r) => classOf(r.student.classId).department], ['반', room], ['특별반', (r) => r.student.special ?? ''], ['기업', company],
  ['직무', job], ['담당교사', teacher], ['실습 상태', (r) => r.status], ['취업 여부', (r) => (r.employed ? '취업' : '미취업')], ['보유 자격증', (r) => certsOf(r.student.id).map((c) => c.name)],
]
const tally = (list: Row[], f: (r: Row) => string) => [...groupBy(list.filter(f), f)].sort((a, b) => a[0].localeCompare(b[0], 'ko')).map(([k, v]) => `${k} ${v.length}명`).join(', ')

export default function Students() {
  const { data, me } = useStore()
  const all = useMemo(() => rows.filter((r) => canSeeStudent(me!, r.student.id)), [data, me])
  const [view, setView] = useState('전체')
  const [q, setQ] = useState('')
  const [pick, setPick] = useState<Record<string, string>>({})
  const [table, setTable] = useState(false)
  const [more, setMore] = useState(false)
  const count = Object.values(pick).filter(Boolean).length

  const list = useMemo(() => all.filter((r) => {
    const t = q.trim().toLowerCase()
    return (!t || [r.student.name, r.student.number, company(r)].some((x) => x.toLowerCase().includes(t))) && filters.every(([k, f]) => !pick[k] || [f(r)].flat().includes(pick[k]))
  }), [q, pick, all])
  const groups = [...groupBy(list, views[view])].sort((a, b) => (a[0] ? 0 : 1) - (b[0] ? 0 : 1) || a[0].localeCompare(b[0], 'ko'))
  const shown = useMemo(() => { const ids = new Set(list.map((r) => r.student.id)); return data.bundles.filter((b) => ids.has(b.student.id)) }, [list, data])
  const clear = () => { setPick({}); setQ('') }

  if (!rows.length) return <div className="mx-auto max-w-[1312px] px-5 py-7 md:px-9"><h1 className="mb-6 text-[32px] leading-tight font-bold tracking-tight">학생</h1><NoData /></div>
  return (
    <div className="mx-auto max-w-[1312px] px-5 py-7 md:px-9">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">{me!.role === '교사' ? '담당 학생' : '학생'} <span className="num text-dusk">{list.length}</span></h1>
        <label className="relative w-full sm:w-80"><Search size={18} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-2" /><input id="student-search" type="search" aria-label="학생 검색" className="field !pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름, 학번, 기업명" /></label>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex max-w-full overflow-x-auto rounded-xl border border-line bg-white p-1" role="group" aria-label="조회 기준">
          {Object.keys(views).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className="relative min-h-10 shrink-0 rounded-lg px-3 font-semibold sm:px-4">{view === v && <motion.span layoutId="view" className="absolute inset-0 rounded-lg bg-dusk" transition={{ type: 'spring', stiffness: 460, damping: 38 }} />}<span className={`relative ${view === v ? 'text-white' : 'text-ink-2'}`}>{v}</span></button>)}
        </div>
        <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="btn-line ml-auto"><SlidersHorizontal size={17} />필터{count > 0 && <span className="num rounded-full bg-dusk px-2 text-[13px] text-white">{count}</span>}</button>
        <button type="button" onClick={() => setTable(!table)} className="btn-line" aria-label={table ? '카드로 보기' : '표로 보기'}>{table ? <LayoutGrid size={18} /> : <List size={18} />}<span className="max-sm:hidden">{table ? '카드' : '표'}</span></button>
        <DownloadStudents bundles={shown} />
      </div>
      {more && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 grid grid-cols-2 gap-3 card p-4 md:grid-cols-4">
          {filters.map(([k, f]) => <label key={k} className="text-[14px] font-semibold">{k}<select id={`filter-${k}`} className="field mt-1 font-normal" value={pick[k] ?? ''} onChange={(e) => setPick({ ...pick, [k]: e.target.value })}><option value="">전체</option>{uniq(all.flatMap(f).filter(Boolean)).sort((a, b) => a.localeCompare(b, 'ko')).map((o) => <option key={o}>{o}</option>)}</select></label>)}
          <button type="button" className="btn-line col-span-full justify-self-start" onClick={clear} disabled={!count && !q}>조건 지우기</button>
        </motion.div>
      )}
      <div className="mt-7 grid gap-10">
        {!all.length && <Empty title="연결된 담당 학생이 없습니다">명단의 담당교사나 순회지도 교사 이름이 회원 이름과 같으면 연결됩니다.</Empty>}
        {all.length > 0 && !list.length && <Empty title="조건에 맞는 학생이 없습니다"><button type="button" className="btn-line mt-3" onClick={clear}>조건 지우기</button></Empty>}
        {groups.map(([name, g]) => (
          <section key={name || 'none'}>
            {view !== '전체' && <div className="mb-3 border-b border-ink pb-2"><h2 className="text-xl font-bold">{name || '실습 이력 없음'} <span className="num font-semibold text-dusk">{g.length}명</span></h2>{name && <p className="num text-[14px] text-ink-2">{view === '반별' ? tally(g, (r) => r.status) : tally(g, room)}{view !== '기업별' && tally(g, company) && <> · {tally(g, company)}</>}</p>}</div>}
            {table ? <Table list={g} /> : (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(158px,1fr))] gap-3">
                {g.map((r) => (
                  <motion.li key={r.student.id} whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 400, damping: 28 }}>
                    <a href={`#student-${r.student.id}--students`} className="card group block h-full overflow-hidden transition-shadow duration-300 hover:shadow-[0_10px_28px_#1b2d551f]">
                      <span className="block overflow-hidden"><Avatar student={r.student} className="transition-transform duration-500 group-hover:scale-[1.04]" /></span>
                      <span className="block p-3.5"><span className="flex flex-wrap items-center justify-between gap-1"><b className="text-[17px]">{r.student.name}</b><Badge status={r.status} /></span><span className="num mt-1 block text-[14px] text-ink-2">{r.student.number} · {room(r)}</span><span className="block truncate text-[14px]">{company(r) || '실습 이력 없음'}</span></span>
                    </a>
                  </motion.li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}

const Table = ({ list }: { list: Row[] }) => (
  <div className="overflow-x-auto">
    <table className="num w-full min-w-[720px] text-left whitespace-nowrap">
      <thead><tr className="border-b border-ink text-[14px]">{['학생', '학번', '학과·반', '기업', '직무', '담당교사', '상태'].map((h) => <th key={h} className="py-2.5 pr-4 font-semibold">{h}</th>)}</tr></thead>
      <tbody>{list.map((r) => (
        <tr key={r.student.id} className="border-b border-line hover:bg-well">
          <td className="py-2 pr-4"><a href={`#student-${r.student.id}--students`} className="flex min-h-11 items-center gap-3 font-semibold hover:underline"><Avatar student={r.student} size={36} />{r.student.name}</a></td>
          <td className="pr-4">{r.student.number}</td><td className="pr-4 text-ink-2">{classOf(r.student.classId).department} {room(r)}</td><td className="pr-4">{company(r) || '없음'}</td><td className="pr-4 text-ink-2">{r.latest ? jobOf(r.latest.jobId).name : ''}</td><td className="pr-4 text-ink-2">{teacher(r)}</td><td><Badge status={r.status} /></td>
        </tr>
      ))}</tbody>
    </table>
  </div>
)
