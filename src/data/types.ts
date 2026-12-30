/** docs/02-database.md 의 시트 구조를 따른다. 날짜는 모두 'YYYY-MM-DD' 문자열. */
export type MemberStatus = '승인 대기' | '승인' | '거절' | '중지' | '미가입'
export interface Teacher { id: string; name: string; email: string; role: '관리자' | '교사'; status: MemberStatus; requestedAt?: string }
export interface ClassRoom { id: string; year: number; department: string; grade: number; room: number; homeroomId: string }
export interface Student { id: string; name: string; gender: '남' | '여'; year: number; number: string; classId: string; special?: string }
export interface Company { id: string; name: string; address: string; contact: string; phone: string; teacherId: string }
export interface Job { id: string; name: string; category: string }
export interface Internship {
  id: string; studentId: string; companyId: string; jobId: string; teacherId: string; visitTeacherId: string
  start: string; plannedEnd: string; actualEnd?: string; days: number; note?: string
}
export interface ReturnCase {
  id: string; internshipId: string; date: string; reason: string; detail: string; teacherId: string
  docs: { name: string; done: boolean }[]
  followups: { date: string; kind: '교육계획' | '상담' | '취업 준비'; text: string; state: '예정' | '진행' | '완료' }[]
}
export interface Employment { id: string; studentId: string; companyId: string; jobId: string; date: string; type: string; internshipId?: string }
export interface Certificate { id: string; studentId: string; name: string; issuer: string; date: string }
export interface Agreement { id: string; internshipIds: string[]; fileName: string; date: string }
export interface VisitStudent { internshipId: string; work: string; adapt: string; note: string; followup: string; submittedAt?: string; confirmedAt?: string }
export interface Photo { name: string; url: string }
export interface Visit {
  id: string; companyId: string; date: string; teacherId: string; method: string; interview: string
  students: VisitStudent[]
  /** 시연판에서는 메모리에만 있고 저장되지 않는다. */
  photos?: Photo[]
}
export type InternshipStatus = '실습 예정' | '실습 중' | '실습 종료' | '취업 전환' | '복교'
