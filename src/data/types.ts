/**
 * docs/02-database.md 의 시트 구조를 따른다. 날짜는 모두 'YYYY-MM-DD' 문자열.
 * 시연판에서 teacherId, visitTeacherId 에는 교사 이름이 들어간다. 엑셀에 교사 ID가 없기 때문이며,
 * 데이터베이스를 연결할 때 회원의 teacher_id 로 바꾼다.
 */
export type MemberStatus = '승인 대기' | '승인' | '거절' | '중지' | '미가입'
export interface Teacher { id: string; name: string; email: string; role: '관리자' | '교사'; status: MemberStatus; requestedAt?: string; key?: { salt: string; hash: string } }
export interface ClassRoom { id: string; year: number; department: string; grade: number; room: number }
export interface Student { id: string; name: string; gender: '남' | '여'; year: number; number: string; classId: string; special?: string }
export interface Company { id: string; name: string; address: string; contact: string; phone: string }
export interface Job { id: string; name: string; category: string }
export interface Internship {
  id: string; studentId: string; companyId: string; jobId: string; teacherId: string; visitTeacherId: string
  start: string; plannedEnd: string; actualEnd?: string; days?: number; note?: string
}
export interface ReturnCase {
  id: string; internshipId: string; date: string; reason: string; detail: string; teacherId: string
  /** byFile: 파일을 올려서 제출된 서류 */ docs: { name: string; done: boolean; byFile?: boolean }[]
  followups: { date: string; kind: '교육계획' | '상담' | '취업 준비'; text: string; state: '예정' | '진행' | '완료' }[]
}
export interface Employment { id: string; studentId: string; companyId: string; jobId: string; date: string; type: string; internshipId?: string }
export interface Certificate { id: string; studentId: string; name: string; date?: string }
export interface Agreement { id: string; internshipIds: string[]; fileName: string }
export interface VisitStudent { internshipId: string; work: string; adapt: string; note: string; followup: string; submittedAt?: string; confirmedAt?: string }
export interface Photo { name: string; url: string }
export interface Visit {
  id: string; companyId: string; date: string; teacherId: string; method: string; interview: string
  students: VisitStudent[]
}
export type InternshipStatus = '실습 예정' | '실습 중' | '실습 종료' | '취업 전환' | '복교'

/** 학생 한 명에 딸린 모든 기록. 업로드와 저장의 단위다. */
export interface Bundle {
  student: Student; classRoom: ClassRoom; companies: Company[]; jobs: Job[]
  internships: Internship[]; returns: ReturnCase[]; employments: Employment[]; certificates: Certificate[]; agreements: Agreement[]
}
export interface Dataset { /** 파일에 기준일이 있으면 그 날짜, 없으면 오늘 */ today?: string; bundles: Bundle[] }
