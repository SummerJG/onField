/**
 * 저장된 학생 묶음을 화면에서 쓰기 좋은 표로 펼치고 상태를 계산한다. 규칙: docs/02-database.md 6장
 * 아래 let 값들은 StoreProvider가 자료가 바뀔 때마다 hydrate로 다시 채운다.
 */
import type { Agreement, Certificate, ClassRoom, Company, Dataset, Employment, Internship, InternshipStatus, Job, ReturnCase, Student, Teacher, Visit } from '../data/types'
import { statusFrom } from './importer'

export const AGREEMENT_LABEL = '현장실습 협약서'
export interface Row { student: Student; latest?: Internship; status: InternshipStatus | '실습 전'; employed: boolean }

const pad = (n: number) => String(n).padStart(2, '0')
export const realToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }

export let TODAY = realToday()
export let YEAR = 0
export let students: Student[] = []
export let companies: Company[] = []
export let internships: Internship[] = []
export let returns: ReturnCase[] = []
export let employments: Employment[] = []
export let certificates: Certificate[] = []
export let rows: Row[] = []
export let active: Internship[] = []
let maps = { student: new Map<string, Student>(), company: new Map<string, Company>(), job: new Map<string, Job>(), room: new Map<string, ClassRoom>(), internship: new Map<string, Internship>(), ret: new Map<string, ReturnCase>(), agr: new Map<string, Agreement>(), hired: new Set<string>() }

export function hydrate(data: Dataset) {
  const b = data.bundles
  const index = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]))
  TODAY = data.today ?? realToday()
  students = b.map((x) => x.student)
  YEAR = Math.max(0, ...students.map((s) => s.year))
  internships = b.flatMap((x) => x.internships)
  returns = b.flatMap((x) => x.returns)
  employments = b.flatMap((x) => x.employments)
  certificates = b.flatMap((x) => x.certificates)
  const co = new Map<string, Company>()
  for (const c of b.flatMap((x) => x.companies)) { const o = co.get(c.id); co.set(c.id, o ? { ...o, address: o.address || c.address, contact: o.contact || c.contact, phone: o.phone || c.phone } : c) }
  companies = [...co.values()]
  maps = {
    student: index(students), company: co, job: index(b.flatMap((x) => x.jobs)), room: index(b.map((x) => x.classRoom)), internship: index(internships),
    ret: new Map(returns.map((r) => [r.internshipId, r])), agr: new Map(b.flatMap((x) => x.agreements).flatMap((a) => a.internshipIds.map((i) => [i, a] as const))),
    hired: new Set(employments.flatMap((e) => e.internshipId ?? [])),
  }
  rows = b.map(({ student, employments: e }) => {
    const latest = internshipsOf(student.id)[0]
    return { student, latest, status: latest ? statusOf(latest) : '실습 전', employed: e.length > 0 }
  })
  active = internships.filter((i) => statusOf(i) === '실습 중')
}

export const findStudent = (id: string) => maps.student.get(id)
export const studentOf = (id: string) => maps.student.get(id)!
export const companyOf = (id: string) => maps.company.get(id)!
export const jobOf = (id: string) => maps.job.get(id)!
export const classOf = (id: string) => maps.room.get(id)!
export const internshipOf = (id: string) => maps.internship.get(id)!
export const teacherName = (name: string) => name || '미지정'
export const returnOf = (it: Internship) => maps.ret.get(it.id)
export const agreementOf = (it: Internship) => maps.agr.get(it.id)
export const statusOf = (it: Internship) => statusFrom(it, maps.ret.has(it.id), maps.hired.has(it.id), TODAY)
export const internshipsOf = (studentId: string) => internships.filter((i) => i.studentId === studentId).sort((a, b) => b.start.localeCompare(a.start))
export const certsOf = (studentId: string) => certificates.filter((c) => c.studentId === studentId)
export const cumulative = (s: InternshipStatus) => new Set(internships.filter((i) => statusOf(i) === s).map((i) => i.studentId)).size
/** 완료 기준(시연 기본값): 실습 기간 중 1회 이상 */
export const visitsOf = (it: Internship, visits: Visit[]) => visits.filter((v) => v.students.some((s) => s.internshipId === it.id))

/** 교사는 담당하거나 순회지도하는 학생만, 관리자는 모두 본다. */
export const canSee = (me: Teacher) => (it: Internship) => me.role === '관리자' || it.teacherId === me.name || it.visitTeacherId === me.name
export const canSeeStudent = (me: Teacher, studentId: string) => me.role === '관리자' || internshipsOf(studentId).some(canSee(me))

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
export const fmt = (d: string) => { const [y, m, day] = d.split('-').map(Number); return `${y}. ${m}. ${day}.` }
export const fmtShort = (d: string) => { const [, m, day] = d.split('-').map(Number); return `${m}월 ${day}일` }
export const uniq = <T,>(a: T[]) => [...new Set(a)]
export function groupBy<T>(list: T[], key: (x: T) => string) {
  const m = new Map<string, T[]>()
  for (const x of list) { const k = key(x); const g = m.get(k); if (g) g.push(x); else m.set(k, [x]) }
  return m
}
