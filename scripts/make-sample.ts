/** 예시 파일과 빈 양식을 만든다: npm run sample */
import writeExcelFile from 'write-excel-file/node'
import { GUIDE_SHEET, STUDENT_SHEET, VISIT_SHEET, columns, guideSheet, sheetOf, visitColumns, type Row } from '../src/lib/columns.ts'
import * as d from './sample-data.ts'

const teacher = (id: string) => d.teachers.find((t) => t.id === id)!.name
const status = (it: (typeof d.internships)[number]) =>
  d.returns.some((r) => r.internshipId === it.id) ? '복교' : d.employments.some((e) => e.internshipId === it.id) ? '취업 전환'
    : it.actualEnd ? '실습 종료' : it.start > d.TODAY ? '실습 예정' : '현장실습 중'

const rows: Row[] = d.students.flatMap((s) => {
  const c = d.classes.find((x) => x.id === s.classId)!
  const base: Row = {
    year: s.year, department: c.department, grade: c.grade, room: c.room, number: s.number, name: s.name, gender: s.gender, special: s.special,
    certs: d.certificates.filter((x) => x.studentId === s.id).map((x) => `${x.name}(${x.date})`).join(', '),
  }
  const its = d.internships.filter((i) => i.studentId === s.id)
  const general = d.employments.find((e) => e.studentId === s.id && !e.internshipId)
  if (!its.length) {
    if (!general) return [{ ...base, status: '현장실습 전' }]
    const j = d.jobs.find((x) => x.id === general.jobId)!
    return [{ ...base, company: d.companies.find((x) => x.id === general.companyId)!.name, job: j.name, category: j.category, hireDate: general.date, hireType: general.type }]
  }
  return its.map((it): Row => {
    const co = d.companies.find((x) => x.id === it.companyId)!, j = d.jobs.find((x) => x.id === it.jobId)!
    const r = d.returns.find((x) => x.internshipId === it.id), e = d.employments.find((x) => x.internshipId === it.id)
    return {
      ...base, status: status(it), company: co.name, address: co.address, contact: co.contact, phone: co.phone, job: j.name, category: j.category,
      teacher: teacher(it.teacherId), visitTeacher: teacher(it.visitTeacherId), start: it.start, plannedEnd: it.plannedEnd, actualEnd: it.actualEnd, days: it.days,
      agreement: d.agreements.some((a) => a.internshipIds.includes(it.id)) ? '제출' : '미제출',
      returnDate: r?.date, returnReason: r?.reason, returnDocs: r?.docs.filter((x) => x.done).map((x) => x.name).join(', '), hireDate: e?.date, hireType: e?.type, note: r?.detail,
    }
  })
})
const visits: Row[] = d.demoVisits.flatMap((v) => v.students.map((s) => {
  const st = d.students.find((x) => x.id === d.internships.find((i) => i.id === s.internshipId)!.studentId)!
  return { year: st.year, number: st.number, date: v.date, teacher: teacher(v.teacherId), method: v.method, interview: v.interview, work: s.work, adapt: s.adapt, note: s.note, followup: s.followup, submitted: s.submittedAt, confirmed: s.confirmedAt }
}))
const make = (file: string, a: Row[], b: Row[], today: string) =>
  writeExcelFile([sheetOf(STUDENT_SHEET, columns, a), sheetOf(VISIT_SHEET, visitColumns, b), guideSheet(today)] as never, { fontFamily: '맑은 고딕', fontSize: 10 }).toFile(file)
await make('samples/example-students.xlsx', rows, visits, d.TODAY)
await make('samples/blank-template.xlsx', [], [], '')
console.log(`학생 ${d.students.length}명, 명단 ${rows.length}줄, 순회지도 ${visits.length}줄, 시트 ${[STUDENT_SHEET, VISIT_SHEET, GUIDE_SHEET].join('/')}`)
