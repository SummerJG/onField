import type { Teacher } from './types'

/** 로그인 화면에 미리 채워 두는 시연용 값. 공개되는 값이므로 실제로 쓰는 비밀번호를 적지 말 것. */
export const demoLogin = { 관리자: 'gyeongbokbis@clode.com', 교사: 'teacher@clode.com', password: '0000' } as const

/** 예시 회원. 교사 이름이 엑셀의 '담당교사', '순회지도 교사'와 같으면 담당 학생으로 연결된다. */
export const teachers: Teacher[] = [
  { id: 'TCH-000001', name: '고지현', email: demoLogin.관리자, role: '관리자', status: '승인' },
  { id: 'TCH-000002', name: '도민재', email: demoLogin.교사, role: '교사', status: '승인' },
  { id: 'TCH-000003', name: '유하람', email: 'haram@clode.com', role: '교사', status: '승인' },
  { id: 'TCH-000004', name: '백지온', email: 'jion@clode.com', role: '교사', status: '승인' },
  { id: 'TCH-000005', name: '남은채', email: 'eunchae@clode.com', role: '교사', status: '승인' },
  { id: 'TCH-000006', name: '서다온', email: 'daon@clode.com', role: '교사', status: '승인 대기', requestedAt: '2026-12-29' },
  { id: 'TCH-000007', name: '문가람', email: 'garam@clode.com', role: '교사', status: '승인 대기', requestedAt: '2026-12-30' },
]
