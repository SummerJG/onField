import { motion } from 'motion/react'
import { Award, BriefcaseBusiness, Building2, Camera, Check, FileText, Flag, Image as ImageIcon, ImagePlus, MapPin, MessageCircle, RefreshCw, Star, type LucideIcon } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { FieldPhoto, useLightbox } from '../components/Lightbox'
import { Badge, IconTile, Wave, type Tone } from '../components/ui'
import type { Student } from '../data/types'
import { agreementKey } from '../lib/docs'
import { toPhotos } from '../lib/files'
import { AGREEMENT_LABEL, TODAY, agreementOf, certsOf, classOf, companyOf, daysBetween, employments, fmt, internshipsOf, jobOf, returnOf, rows, statusOf, teacherName, visitsOf } from '../lib/derive'
import { useStore } from '../lib/store'

interface Event { date: string; icon: LucideIcon; title: string; text?: string; tone?: Tone }


export default function StudentDetail({ student }: { student: Student }) {
  const { visits, me, photos, docs, setIdPhoto, addField, setCover, notify } = useStore()
  const zoom = useLightbox()
  // 읽을 수 없는 사진은 알려 준다.
  const pick = async (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])]
    input.value = ''
    const r = await toPhotos(files)
    if (r.failed.length) notify(`읽을 수 없는 사진이 있습니다: ${r.failed.join(', ')}`)
    return r.photos
  }
  const row = rows.find((r) => r.student.id === student.id)!
  const list = internshipsOf(student.id)
  const room = classOf(student.classId)
  const certs = certsOf(student.id)
  const now = row.latest
  const canVisit = now && row.status === '실습 중' && (me!.role === '관리자' || now.visitTeacherId === me!.name || now.teacherId === me!.name)

  const events: Event[] = [
    ...list.flatMap((it): Event[] => {
      const c = companyOf(it.companyId).name, r = returnOf(it), s = statusOf(it)
      return [
        { date: it.start, icon: Building2, title: s === '실습 예정' ? `${c} 실습 시작 예정` : `${c} 실습 시작`, text: jobOf(it.jobId).name },
        ...(it.actualEnd ? [{ date: it.actualEnd, icon: Flag, title: `${c} 실습 종료`, text: it.days === undefined ? undefined : `실제 출석 ${it.days}일` }] : []),
        ...visitsOf(it, visits).map((v) => { const e = v.students.find((x) => x.internshipId === it.id)!; return { date: v.date, icon: MapPin, title: `순회지도 · ${teacherName(v.teacherId)}`, text: [e.work, e.adapt].filter(Boolean).join(' ') } }),
        ...(r ? [{ date: r.date, icon: RefreshCw, title: `복교 · ${r.reason}`, text: r.detail, tone: 'rose' as const }, ...r.followups.map((f) => ({ date: f.date, icon: MessageCircle, title: `${f.kind} · ${f.state}`, text: f.text }))] : []),
      ]
    }),
    ...employments.filter((e) => e.studentId === student.id).map((e) => ({ date: e.date, icon: BriefcaseBusiness, tone: 'olive' as const, title: `${companyOf(e.companyId).name} 취업`, text: e.internshipId ? '현장실습에서 취업으로 전환' : '일반 취업' })),
    ...certs.filter((c) => c.date).map((c) => ({ date: c.date!, icon: Award, tone: 'lemon' as const, title: c.name, text: '자격증 취득' })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  const id = photos.id[student.id]
  const visitPhotos = visits.filter((v) => v.students.some((s) => list.some((i) => i.id === s.internshipId))).flatMap((v) => photos.visit[v.id] ?? [])
  const gallery = [...(photos.field[student.id] ?? []), ...visitPhotos]
  const main = gallery.find((p) => p.url === photos.cover[student.id]) ?? gallery[0]
  const ret = list.map(returnOf).find((r) => r && r.docs.some((d) => !d.done))

  return (
    <article>
      <header className="relative overflow-hidden bg-dusk-soft px-6 pt-8 pb-7 md:pr-20 md:pl-10">
        <Wave className="text-white/60" />
        <div className="relative flex flex-wrap items-end gap-x-6 gap-y-5">
          <motion.div initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }} className="relative w-[132px]">
            {id ? <button type="button" className="group block w-full cursor-zoom-in overflow-hidden rounded-[20px] ring-4 ring-white" aria-label="증명사진 확대" onClick={() => zoom([{ name: `${student.name} 증명사진`, url: id }])}><Avatar student={student} className="transition-transform duration-500 group-hover:scale-[1.04]" /></button> : <Avatar student={student} className="rounded-[20px] ring-4 ring-white" />}
            <label className="absolute -right-2 -bottom-2 grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-dusk transition-colors hover:bg-dusk hover:text-white has-focus-visible:outline-2" title={id ? '증명사진 바꾸기' : '증명사진 등록'}><Camera size={19} /><input id="id-photo" type="file" accept="image/*" className="sr-only" aria-label={id ? '증명사진 바꾸기' : '증명사진 등록'} onChange={(e) => void pick(e.target).then((p) => { if (p.length) { setIdPhoto(student.id, p[0].url); notify('증명사진을 등록했습니다.') } })} /></label>
          </motion.div>
          <div className="min-w-0 flex-1 basis-52">
            <Badge status={row.status} />
            <h2 className="mt-1.5 text-[40px] leading-tight font-extrabold tracking-tight">{student.name}</h2>
            <p className="num font-medium">{student.number} · {room.department} {room.grade}학년 {room.room}반{student.special && ` · ${student.special}`}</p>
            {canVisit && <a href={`#visits--${student.id}`} className="btn-ink mt-4"><MapPin size={18} />순회지도 기록</a>}
          </div>
          {main && <div className="w-full sm:w-[272px] sm:max-md:hidden"><FieldPhoto photo={main} onOpen={() => zoom(gallery, gallery.indexOf(main))}><span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-white/95 px-3 py-1 text-[13px] font-semibold">{main.name}</span></FieldPhoto></div>}
        </div>
      </header>
      <section className="px-6 pt-8 md:px-10">
        <h3 className="text-xl font-bold">현장실습 사진 {gallery.length > 0 && <span className="num text-dusk">{gallery.length}</span>}</h3>
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {gallery.map((p, i) => (
            <motion.li key={p.url} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <FieldPhoto photo={p} onOpen={() => zoom(gallery, i)}>
                <button type="button" aria-pressed={p === main} aria-label={p === main ? `${p.name}, 대표 사진` : `${p.name}을(를) 대표 사진으로 지정`} title="대표 사진" onClick={() => setCover(student.id, p.url)} className={`absolute top-1.5 right-1.5 grid size-11 place-items-center rounded-full transition-colors ${p === main ? 'bg-lemon text-ink' : 'bg-white/90 text-ink-2 hover:text-ink'}`}><Star size={18} fill={p === main ? 'currentColor' : 'none'} /></button>
              </FieldPhoto>
              <p className="mt-1.5 text-[14px] font-medium">{p.name}</p>
            </motion.li>
          ))}
          {!gallery.length && <li><span className="grid aspect-[4/3] place-content-center justify-items-center gap-1 rounded-2xl bg-dusk-soft text-dusk"><ImageIcon size={34} strokeWidth={1.600} /><span className="text-[13px] font-semibold">No Image</span></span></li>}
          <li><label className="grid aspect-[4/3] cursor-pointer place-content-center justify-items-center gap-1 rounded-2xl border-2 border-dashed border-dusk/35 text-dusk transition-colors hover:border-dusk hover:bg-dusk-soft has-focus-visible:outline-2"><ImagePlus size={24} /><span className="text-[14px] font-semibold">사진 추가</span><input id="field-photo" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => void pick(e.target).then((p) => { if (p.length) { addField(student.id, p); notify(`사진 ${p.length}장을 추가했습니다.`) } })} /></label></li>
        </ul>
        <p className="mt-2 text-[13px] text-ink-2">추가한 사진은 이 브라우저에만 저장됩니다.</p>
      </section>
      <div className="grid gap-10 px-6 py-8 md:grid-cols-[1fr_270px] md:px-10">
        <section>
          <h3 className="text-xl font-bold">지나온 기록</h3>
          {!events.length && <p className="mt-4 text-ink-2">아직 기록이 없습니다.</p>}
          <ol className="mt-5">
            {events.map((e, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + Math.min(i, 10) * 0.035 }} className="relative flex gap-4 pb-6">
                {i < events.length - 1 && <span className="absolute top-10 bottom-0 left-[19px] w-px bg-line" />}
                <span className={e.date > TODAY ? 'opacity-55' : ''}><IconTile icon={e.icon} tone={e.tone} /></span>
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
                {([['기업', companyOf(now.companyId).name], ['직무', jobOf(now.jobId).name], ['장소', companyOf(now.companyId).address], ['기간', `${fmt(now.start)} ~ ${fmt(now.actualEnd ?? returnOf(now)?.date ?? now.plannedEnd)}`], ['출석', now.days === undefined ? '' : `${now.days}일`], ['기업 담당', `${companyOf(now.companyId).contact} ${companyOf(now.companyId).phone}`], ['담당교사', teacherName(now.teacherId)], ['순회지도', teacherName(now.visitTeacherId)]] as [string, string][]).filter(([, v]) => v.trim()).map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-2">{k}</dt><dd className="font-medium">{v}</dd></div>)}
              </dl>
              {row.status === '실습 중' && <p className="num mt-4 rounded-xl bg-well px-3.5 py-2.5 font-semibold">{now.plannedEnd < TODAY ? `예정 종료일이 ${daysBetween(now.plannedEnd, TODAY)}일 지났습니다` : `종료까지 ${daysBetween(TODAY, now.plannedEnd)}일`}</p>}
            </section>
          )}
          <section>
            <h3 className="flex items-baseline justify-between border-b border-ink pb-2 font-bold"><span>보유 자격증 <span className="num text-dusk">{certs.length}</span></span><a href={`#certificates--${student.id}`} className="text-[14px] font-semibold text-ink-2 underline underline-offset-2">추가·수정</a></h3>
            {certs.length > 0 && <ul className="mt-3 grid gap-2">{certs.map((c) => <li key={c.id} className="flex items-baseline justify-between gap-3"><span className="font-medium">{c.name}</span>{c.date && <span className="num shrink-0 text-[13px] text-ink-2">{fmt(c.date)}</span>}</li>)}</ul>}
          </section>
          {list.length > 0 && (
            <section>
              <h3 className="border-b border-ink pb-2 font-bold">{AGREEMENT_LABEL}</h3>
              <ul className="mt-3 grid gap-2.5">{list.map((it) => { const a = agreementOf(it); return <li key={it.id} className="flex gap-3"><FileText size={19} className={`mt-0.5 shrink-0 ${a ? 'text-dusk' : 'text-rose'}`} /><span><b className="block font-semibold">{companyOf(it.companyId).name}</b>{docs[agreementKey(it.id)]?.map((f) => <span key={f.id} className="block text-[14px] break-all">{f.name}</span>)}<a href={`#agreements--${student.id}`} className={`text-[14px] underline underline-offset-2 ${a ? 'text-ink-2' : 'font-semibold text-rose'}`}>{docs[agreementKey(it.id)]?.length ? '협약서 열람' : a ? '제출됨, 파일 없음' : '미제출, 파일 올리기'}</a></span></li> })}</ul>
            </section>
          )}
          {ret && (
            <section>
              <h3 className="flex items-baseline justify-between border-b border-ink pb-2 font-bold">복교 서류<a href={`#returns--${student.id}`} className="text-[14px] font-semibold text-ink-2 underline underline-offset-2">파일 보기</a></h3>
              <ul className="mt-3 grid gap-2">{ret.docs.map((d) => <li key={d.name} className="flex items-center gap-2.5"><span className={`grid size-5 place-items-center rounded-md ${d.done ? 'bg-ink text-white' : 'border-2 border-rose'}`}>{d.done && <Check size={14} />}</span><span className="flex-1">{d.name}</span><span className={`text-[13px] ${d.done ? 'text-ink-2' : 'font-semibold text-rose'}`}>{d.done ? '제출' : '미제출'}</span></li>)}</ul>
            </section>
          )}
        </aside>
      </div>
    </article>
  )
}
