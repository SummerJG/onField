/** 엑셀의 줄을 학생 기록으로 바꾸고, 기존 기록과 비교·병합한다. 화면이나 저장소를 건드리지 않는 순수 함수만 둔다. */
import type { Bundle, Company, Dataset, Employment, Internship, InternshipStatus, Job, ReturnCase, Visit, VisitStudent } from '../data/types'
import { GUIDE_SHEET, RETURN_DOCS, columns, visitColumns, type Column, type Row } from './columns'

export type Cell = string | number | boolean | Date | null | undefined
export interface Sheet { sheet: string; data: Cell[][] }
export interface Issue { where: string; text: string }
export interface Parsed { bundles: Bundle[]; visits: Visit[]; today?: string; errors: Issue[]; warnings: Issue[] }

const squash = (s: string) => s.replace(/\([^)]*\)/g, '').replace(/[\s*·_]/g, '').toLowerCase()
const text = (c: Cell) => (c instanceof Date ? c.toISOString().slice(0, 10) : c == null ? '' : String(c).trim())

/** 엑셀 날짜, 날짜 일련번호, '2026-10-05'·'2026. 10. 5.'·'2026년 10월 5일' 형식을 읽는다. 읽을 수 없으면 null. */
export function toDate(c: Cell): string | undefined | null {
  if (c == null || c === '') return undefined
  if (c instanceof Date) return Number.isNaN(+c) ? null : c.toISOString().slice(0, 10)
  if (typeof c === 'number' || /^\d{5}$/.test(String(c).trim())) {
    const n = Number(c)
    return n > 30000 && n < 80000 ? new Date(Math.round((n - 25569) * 864e5)).toISOString().slice(0, 10) : null
  }
  const s = String(c).trim()
  if (!s) return undefined
  const m = /^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*[.일]?$/.exec(s)
  if (!m) return null
  const iso = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
  const d = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === iso ? iso : null
}
/** 괄호 안의 쉼표에서는 나누지 않는다. */
const list = (s: string) => s.split(/[,;\n](?![^(]*\))/).map((x) => x.trim()).filter(Boolean)

function table(sheet: Sheet, cols: Column[], must: string[]) {
  const names = cols.map((c) => [c.header, ...(c.alias ?? [])].map(squash))
  for (let r = 0; r < Math.min(sheet.data.length, 15); r++) {
    const at = names.map((n) => sheet.data[r].findIndex((c) => typeof c === 'string' && n.includes(squash(c))))
    if (must.every((k) => at[cols.findIndex((c) => c.key === k)] >= 0)) {
      const rows = sheet.data.slice(r + 1).map((cells, i) => ({ line: r + i + 2, get: (k: string) => { const x = at[cols.findIndex((c) => c.key === k)]; return x < 0 ? null : cells[x] } }))
        .filter((row) => cols.some((c) => text(row.get(c.key))))
      return { rows, missing: (k: string) => at[cols.findIndex((c) => c.key === k)] < 0 }
    }
  }
}

const states: [RegExp, InternshipStatus | '실습 전'][] = [
  [/^(현장)?실습(예정)$|^예정$/, '실습 예정'], [/복교/, '복교'], [/취업/, '취업 전환'], [/종료|완료/, '실습 종료'], [/중$|진행/, '실습 중'], [/전$|없음|미실시|미참여/, '실습 전'],
]
export const statusFrom = (it: Internship, returned: boolean, hired: boolean, today: string): InternshipStatus =>
  returned ? '복교' : hired ? '취업 전환' : it.actualEnd && it.actualEnd <= today ? '실습 종료' : it.start > today ? '실습 예정' : '실습 중'

export function parseSheets(sheets: Sheet[], fallbackToday: string, known: Bundle[] = []): Parsed {
  const errors: Issue[] = [], warnings: Issue[] = []
  let today: string | undefined
  for (const s of sheets) if (s.sheet === GUIDE_SHEET) for (const row of s.data) if (text(row[0]) === '기준일') today = toDate(row[1]) ?? undefined
  const now = today ?? fallbackToday
  const main = sheets.map((s) => ({ s, t: table(s, columns, ['number', 'name']) })).find((x) => x.t)
  if (!main) {
    const v = sheets.some((s) => table(s, visitColumns, ['number', 'date']))
    if (!v) return { bundles: [], visits: [], today, warnings, errors: [{ where: '파일', text: "'학번'과 '이름' 열을 찾지 못했습니다. 양식의 첫 줄 제목을 그대로 두었는지 확인해 주세요." }] }
  }

  const map = new Map<string, Bundle>()
  const bad = new Set<string>()
  for (const row of main?.t!.rows ?? []) {
    const where = `${main!.s.sheet} ${row.line}줄`
    const v = (k: string) => text(row.get(k))
    const fail: string[] = []
    const date = (k: string) => {
      const d = toDate(row.get(k))
      if (d === null) fail.push(`${columns.find((c) => c.key === k)!.header} '${v(k)}'을(를) 날짜로 읽을 수 없습니다. 예: 2026-10-05`)
      return d ?? undefined
    }
    const int = (k: string) => { const m = /\d+/.exec(v(k)); return m ? Number(m[0]) : undefined }
    const number = v('number'), year = int('year')
    if (!number) { errors.push({ where, text: '학번이 비어 있습니다.' }); continue }
    if (!year) { errors.push({ where, text: '학년도가 비어 있습니다.' }); continue }
    const id = `S${year}-${number.replace(/[^0-9a-zA-Z]/g, '')}`
    const prev = map.get(id)
    const name = v('name') || prev?.student.name || ''
    const g = v('gender'), gender = /^(남|m)/i.test(g) ? '남' : /^(여|f)/i.test(g) ? '여' : prev?.student.gender
    const room = int('room') ?? prev?.classRoom.room, department = v('department') || prev?.classRoom.department
    if (!name) fail.push('이름이 비어 있습니다.')
    if (!gender) fail.push("성별은 '남' 또는 '여'로 적어 주세요.")
    if (!room) fail.push('반이 비어 있습니다.')
    if (!department) fail.push('학과가 비어 있습니다.')
    if (prev && name !== prev.student.name) fail.push(`학번 ${number}이(가) ${prev.student.name} 학생과 겹칩니다.`)

    const companyName = v('company'), jobName = v('job') || '직무 미정'
    const start = date('start'), plannedEnd = date('plannedEnd'), actualEnd = date('actualEnd'), back = date('returnDate'), hired = date('hireDate')
    const said = v('status') ? states.find(([re]) => re.test(v('status').replace(/\s/g, '')))?.[1] : undefined
    const general = !!hired && !start
    const did = !general && (!!start || !!companyName || !!back || (!!said && said !== '실습 전'))
    if (did) {
      if (!companyName) fail.push('기업명이 비어 있습니다.')
      if (!start && !fail.some((f) => f.startsWith('실습 시작일'))) fail.push('실습 시작일이 비어 있습니다.')
      if (!plannedEnd && !fail.some((f) => f.startsWith('예정 종료일'))) fail.push('예정 종료일이 비어 있습니다.')
      if (start && plannedEnd && plannedEnd < start) fail.push('예정 종료일이 시작일보다 빠릅니다.')
      if (start && actualEnd && actualEnd < start) fail.push('실제 종료일이 시작일보다 빠릅니다.')
      if (start && back && back < start) fail.push('복교일이 시작일보다 빠릅니다.')
      if (back && hired) fail.push('한 실습에 복교일과 취업일이 함께 있습니다. 하나만 남겨 주세요.')
      if (said === '복교' && !back) fail.push("상태가 '복교'인데 복교일이 비어 있습니다.")
      if (said === '취업 전환' && !hired) fail.push("상태가 '취업 전환'인데 취업일이 비어 있습니다.")
      if (said === '실습 종료' && !actualEnd) fail.push("상태가 '실습 종료'인데 실제 종료일이 비어 있습니다.")
    } else if (general && !companyName) fail.push('취업한 기업명이 비어 있습니다.')
    if (fail.length) { fail.forEach((t) => errors.push({ where, text: t })); bad.add(id); continue }

    const grade = int('grade') ?? prev?.classRoom.grade ?? 3
    const b: Bundle = prev ?? {
      student: { id, name, gender: gender as '남' | '여', year, number, classId: `${year}|${department}|${grade}|${room}` },
      classRoom: { id: `${year}|${department}|${grade}|${room}`, year, department: department!, grade, room: room! },
      companies: [], jobs: [], internships: [], returns: [], employments: [], certificates: [], agreements: [],
    }
    map.set(id, b)
    if (v('special')) b.student.special = v('special')
    for (const c of list(v('certs'))) {
      const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(c), d = m ? toDate(m[2]) : undefined
      const cert = m && d ? m[1] : c
      if (!b.certificates.some((x) => x.name === cert)) b.certificates.push({ id: `${id}/${cert}`, studentId: id, name: cert, date: d ?? undefined })
    }
    const company: Company = { id: `COM:${companyName}`, name: companyName, address: v('address'), contact: v('contact'), phone: v('phone') }
    const job: Job = { id: `JOB:${jobName}`, name: jobName, category: v('category') || jobName }
    if (did || general) { if (!b.companies.some((c) => c.id === company.id)) b.companies.push(company); if (!b.jobs.some((j) => j.id === job.id)) b.jobs.push(job) }
    if (general) b.employments.push({ id: `${id}/${hired}/${companyName}`, studentId: id, companyId: company.id, jobId: job.id, date: hired!, type: v('hireType') })
    if (!did) continue
    const it: Internship = {
      id: `${id}/${start}/${companyName}`, studentId: id, companyId: company.id, jobId: job.id, teacherId: v('teacher'), visitTeacherId: v('visitTeacher') || v('teacher'),
      start: start!, plannedEnd: plannedEnd!, actualEnd, days: int('days'), note: v('note') || undefined,
    }
    if (b.internships.some((x) => x.id === it.id)) { errors.push({ where, text: `${name} 학생의 같은 실습이 두 번 적혀 있습니다. 앞의 줄만 사용합니다.` }); continue }
    b.internships.push(it)
    if (back) {
      const got = list(v('returnDocs'))
      const docs = [...RETURN_DOCS.map((n) => ({ name: n, done: got.includes(n) })), ...got.filter((n) => !RETURN_DOCS.includes(n)).map((n) => ({ name: n, done: true }))]
      b.returns.push({ id: `RET:${it.id}`, internshipId: it.id, date: back, reason: v('returnReason') || '사유 미기재', detail: v('note'), teacherId: it.visitTeacherId, docs, followups: [] } satisfies ReturnCase)
    }
    if (hired) b.employments.push({ id: `EMP:${it.id}`, studentId: id, companyId: company.id, jobId: job.id, date: hired, type: v('hireType'), internshipId: it.id } satisfies Employment)
    if (/^(제출|o|y|완료|있음)/i.test(v('agreement'))) b.agreements.push({ id: `AGR:${it.id}`, internshipIds: [it.id], fileName: '제출됨 (파일은 아직 올리지 않음)' })
    const real = statusFrom(it, !!back, !!hired, now)
    if (said && said !== real) warnings.push({ where, text: `${name}: 상태는 '${v('status')}'(이)지만 날짜로 계산하면 '${real}'입니다. 날짜를 따릅니다.` })
  }
  // 한 줄이라도 잘못된 학생은 일부만 들어가지 않도록 통째로 뺀다.
  bad.forEach((id) => map.delete(id))
  const bundles = [...map.values()]

  const visits = new Map<string, Visit>()
  const all = new Map([...known, ...bundles].map((b) => [b.student.id, b]))
  for (const s of sheets) {
    const t = s === main?.s ? undefined : table(s, visitColumns, ['number', 'date'])
    for (const row of t?.rows ?? []) {
      const where = `${s.sheet} ${row.line}줄`, v = (k: string) => text(row.get(k))
      const id = `S${/\d+/.exec(v('year'))?.[0] ?? ''}-${v('number')}`, b = all.get(id)
      const date = toDate(row.get('date')), submitted = toDate(row.get('submitted')), confirmed = toDate(row.get('confirmed'))
      if (bad.has(id)) continue
      if (!b) { errors.push({ where, text: `학번 ${v('number')} 학생을 찾을 수 없습니다.` }); continue }
      if (!date || submitted === null || confirmed === null) { errors.push({ where, text: '방문일이나 보고서 날짜를 읽을 수 없습니다.' }); continue }
      if (!v('teacher')) { errors.push({ where, text: '방문 교사가 비어 있습니다.' }); continue }
      const it = b.internships.filter((i) => i.start <= date && date <= (b.returns.find((r) => r.internshipId === i.id)?.date ?? i.actualEnd ?? '9999')).sort((x, y) => y.start.localeCompare(x.start))[0]
      if (!it) { errors.push({ where, text: `${b.student.name} 학생은 ${date}에 실습 중이 아니었습니다.` }); continue }
      const vid = `VIS:${it.companyId}|${date}|${v('teacher')}`
      const visit = visits.get(vid) ?? { id: vid, companyId: it.companyId, date, teacherId: v('teacher'), method: v('method') || '기업 방문', interview: v('interview'), students: [] }
      if (!visit.students.some((x) => x.internshipId === it.id)) visit.students.push({ internshipId: it.id, work: v('work'), adapt: v('adapt'), note: v('note'), followup: v('followup'), submittedAt: submitted, confirmedAt: confirmed } satisfies VisitStudent)
      visits.set(vid, visit)
    }
  }
  return { bundles, visits: [...visits.values()], today, errors, warnings }
}

/** 새 값이 비어 있으면 기존 값을 지킨다. */
const fill = <T extends object>(a: T, b: T): T => {
  const out = { ...a }
  for (const k of Object.keys(b) as (keyof T)[]) if (b[k] !== undefined && b[k] !== '') out[k] = b[k]
  return out
}
const upsert = <T extends { id: string }>(a: T[], b: T[], join: (x: T, y: T) => T = fill) =>
  [...a.map((x) => { const y = b.find((z) => z.id === x.id); return y ? join(x, y) : x }), ...b.filter((y) => !a.some((x) => x.id === y.id))]

/** 새 파일에 없는 과거 실습은 지우지 않고 그대로 둔다. */
export const mergeBundle = (a: Bundle, b: Bundle): Bundle => ({
  student: fill(a.student, b.student), classRoom: b.classRoom, companies: upsert(a.companies, b.companies), jobs: upsert(a.jobs, b.jobs),
  internships: upsert(a.internships, b.internships), returns: upsert(a.returns, b.returns, (x, y) => ({ ...fill(x, y), followups: x.followups })),
  employments: upsert(a.employments, b.employments), certificates: upsert(a.certificates, b.certificates), agreements: upsert(a.agreements, b.agreements),
})
const stable = (x: unknown): string => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v))

export type Kind = '신규' | '변경' | '동일'
export const compare = (data: Dataset, b: Bundle): Kind => {
  const old = data.bundles.find((x) => x.student.id === b.student.id)
  return !old ? '신규' : stable(mergeBundle(old, b)) === stable(old) ? '동일' : '변경'
}
export function applyImport(data: Dataset, visits: Visit[], p: Parsed, overwrite: boolean) {
  const kinds = new Map(p.bundles.map((b) => [b.student.id, compare(data, b)]))
  const take = p.bundles.filter((b) => kinds.get(b.student.id) === '신규' || (overwrite && kinds.get(b.student.id) === '변경'))
  const bundles = [
    ...data.bundles.map((old) => { const b = take.find((x) => x.student.id === old.student.id); return b ? mergeBundle(old, b) : old }),
    ...take.filter((b) => kinds.get(b.student.id) === '신규'),
  ].sort((a, b) => a.student.id.localeCompare(b.student.id))
  const known = new Set(bundles.flatMap((b) => b.internships.map((i) => i.id)))
  const next = visits.map((v) => ({ ...v, students: [...v.students] }))
  for (const v of p.visits) {
    const mine = v.students.filter((s) => known.has(s.internshipId))
    if (!mine.length) continue
    const old = next.find((x) => x.id === v.id)
    if (!old) { next.push({ ...v, students: mine }); continue }
    if (overwrite) { old.method = v.method; old.interview = v.interview || old.interview }
    for (const s of mine) {
      const i = old.students.findIndex((x) => x.internshipId === s.internshipId)
      if (i < 0) old.students.push(s)
      else if (overwrite) old.students[i] = fill(old.students[i], s)
    }
  }
  return { data: { today: p.bundles.length ? p.today : data.today, bundles } satisfies Dataset, visits: next }
}

/** 화면의 기록을 업로드 양식과 같은 줄로 되돌린다. 받은 파일을 고쳐서 다시 올릴 수 있다. */
export function toRows(bundles: Bundle[], today: string): Row[] {
  return bundles.flatMap((b) => {
    const s = b.student, c = b.classRoom
    const base: Row = { year: s.year, department: c.department, grade: c.grade, room: c.room, number: s.number, name: s.name, gender: s.gender, special: s.special, certs: b.certificates.map((x) => (x.date ? `${x.name}(${x.date})` : x.name)).join(', ') }
    const work = (companyId: string, jobId: string): Row => { const co = b.companies.find((x) => x.id === companyId)!, j = b.jobs.find((x) => x.id === jobId)!; return { company: co.name, address: co.address, contact: co.contact, phone: co.phone, job: j.name, category: j.category } }
    const out: Row[] = [
      ...b.internships.map((it): Row => {
        const r = b.returns.find((x) => x.internshipId === it.id), e = b.employments.find((x) => x.internshipId === it.id), st = statusFrom(it, !!r, !!e, today)
        return { ...base, ...work(it.companyId, it.jobId), status: st === '실습 중' ? '현장실습 중' : st, teacher: it.teacherId, visitTeacher: it.visitTeacherId, start: it.start, plannedEnd: it.plannedEnd, actualEnd: it.actualEnd, days: it.days, agreement: b.agreements.some((a) => a.internshipIds.includes(it.id)) ? '제출' : '미제출', returnDate: r?.date, returnReason: r?.reason, returnDocs: r?.docs.filter((d) => d.done).map((d) => d.name).join(', '), hireDate: e?.date, hireType: e?.type, note: it.note }
      }),
      ...b.employments.filter((e) => !e.internshipId).map((e): Row => ({ ...base, ...work(e.companyId, e.jobId), hireDate: e.date, hireType: e.type })),
    ]
    return out.length ? out : [{ ...base, status: '현장실습 전' }]
  })
}
export function visitRows(visits: Visit[], bundles: Bundle[]): Row[] {
  const by = new Map(bundles.flatMap((b) => b.internships.map((i) => [i.id, b.student] as const)))
  return visits.flatMap((v) => v.students.flatMap((s): Row[] => { const st = by.get(s.internshipId); return st ? [{ year: st.year, number: st.number, date: v.date, teacher: v.teacherId, method: v.method, interview: v.interview, work: s.work, adapt: s.adapt, note: s.note, followup: s.followup, submitted: s.submittedAt, confirmed: s.confirmedAt }] : [] }))
}
