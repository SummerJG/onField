import type { Teacher } from './types'

/** 체험용 회원. 이름이 엑셀의 '담당교사', '순회지도 교사'와 같으면 담당 학생으로 연결된다. */
export const teachers: Teacher[] = [
  { id: 'TCH-000001', name: '한서윤', email: 'admin@onfield.example', role: '관리자', status: '승인' },
  { id: 'TCH-000002', name: '도민재', email: 'teacher@onfield.example', role: '교사', status: '승인' },
  { id: 'TCH-000006', name: '서다온', email: 'daon@onfield.example', role: '교사', status: '승인 대기' },
]
