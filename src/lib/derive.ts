/** 상태는 입력받지 않고 기록으로 계산한다. 규칙: docs/02-database.md 6장 */
import { TODAY, agreements, classes, companies, employments, internships, jobs, returns, students, teachers } from '../data/demo'
import type { Internship, InternshipStatus, Student, Visit } from '../data/types'

const byId = <T extends { id: string }>(list: T[]) => {
  const m = new Map(list.map((x) => [x.id, x]))
  return (id: string) => m.get(id)!
}
export const studentOf = byId(students)
export const companyOf = byId(companies)
export const jobOf = byId(jobs)
export const classOf = byId(classes)
export const internshipOf = byId(internships)
const demoTeacher = byId(teachers)
export const teacherName = (id: string) => demoTeacher(id)?.name ?? '알 수 없음'

export const returnOf = (it: Internship) => returns.find((r) => r.internshipId === it.id)
export const agreementOf = (it: Internship) => agreements.find((a) => a.internshipIds.includes(it.id))

export function statusOf(it: Internship): InternshipStatus {
  if (returnOf(it)) return '복교'
  if (employments.some((e) => e.internshipId === it.id)) return '취업 전환'
  if (it.actualEnd && it.actualEnd <= TODAY) return '실습 종료'
  if (it.start > TODAY) return '실습 예정'
  return '실습 중'
}
export const internshipsOf = (studentId: string) =>
  internships.filter((i) => i.studentId === studentId).sort((a, b) => b.start.localeCompare(a.start))

export interface Row { student: Student; latest?: Internship; status: InternshipStatus | '실습 전'; employed: boolean }
export const rows: Row[] = students.map((student) => {
  const latest = internshipsOf(student.id)[0]
  return { student, latest, status: latest ? statusOf(latest) : '실습 전', employed: employments.some((e) => e.studentId === student.id) }
})

export const active = internships.filter((i) => statusOf(i) === '실습 중')
export const cumulative = (s: InternshipStatus) => {
  const list = internships.filter((i) => statusOf(i) === s)
  return { cases: list.length, people: new Set(list.map((i) => i.studentId)).size }
}
/** 완료 기준(시연 기본값): 실습 기간 중 1회 이상 */
export const visitsOf = (it: Internship, visits: Visit[]) => visits.filter((v) => v.students.some((s) => s.internshipId === it.id))

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
export const fmt = (d: string) => { const [y, m, day] = d.split('-').map(Number); return `${y}. ${m}. ${day}.` }
export const fmtShort = (d: string) => { const [, m, day] = d.split('-').map(Number); return `${m}월 ${day}일` }
export const uniq = <T,>(a: T[]) => [...new Set(a)]
export function groupBy<T>(list: T[], key: (x: T) => string) {
  const m = new Map<string, T[]>()
  for (const x of list) { const k = key(x); const g = m.get(k); if (g) g.push(x); else m.set(k, [x]) }
  return m
}
