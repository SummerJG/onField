/** 예시 엑셀(samples/example-students.xlsx)을 만드는 재료. 앱에는 포함되지 않는다. 모두 가상이며 실제 정보를 넣지 말 것. */
import type { Agreement, Certificate, ClassRoom, Company, Employment, Internship, Job, ReturnCase, Student, Teacher, Visit } from '../src/data/types.ts'

export const YEAR = 2026
/** 시연 결과가 접속 날짜에 따라 달라지지 않도록 기준일을 고정한다. */
export const TODAY = '2026-12-30'
export const AGREEMENT_LABEL = '현장실습 협약서'

const pad = (n: number, w = 6) => String(n).padStart(w, '0')
export const addDays = (d: string, n: number) => {
  const t = new Date(d + 'T00:00:00Z')
  t.setUTCDate(t.getUTCDate() + n)
  return t.toISOString().slice(0, 10)
}

export const teachers: Teacher[] = [
  { id: 'TCH-000001', name: '고지현', email: 'gyeongbokbis@clode.com', role: '관리자', status: '승인' },
  { id: 'TCH-000002', name: '도민재', email: 'teacher@clode.com', role: '교사', status: '승인' },
  { id: 'TCH-000003', name: '유하람', email: 'haram@clode.com', role: '교사', status: '승인' },
  { id: 'TCH-000004', name: '백지온', email: 'jion@clode.com', role: '교사', status: '승인' },
  { id: 'TCH-000005', name: '남은채', email: 'eunchae@clode.com', role: '교사', status: '승인' },
  { id: 'TCH-000006', name: '서다온', email: 'daon@clode.com', role: '교사', status: '승인 대기', requestedAt: '2026-12-29' },
  { id: 'TCH-000007', name: '문가람', email: 'garam@clode.com', role: '교사', status: '승인 대기', requestedAt: '2026-12-30' },
]

export const classes: (ClassRoom & { homeroomId: string })[] = [
  ['국제관광서비스학과', 1, 2], ['국제관광서비스학과', 2, 2], ['스마트경영과', 3, 3], ['AI융합콘텐츠과', 4, 4], ['AI융합콘텐츠과', 5, 4], ['콘텐츠디자인과', 6, 5], ['콘텐츠디자인과', 7, 5],
].map(([department, room, t]) => ({ id: `CLS-${pad(room as number)}`, year: YEAR, department: department as string, grade: 3, room: room as number, homeroomId: `TCH-${pad(t as number)}` }))

export const jobs: Job[] = [
  ['호텔 프런트', '관광서비스'], ['여행 상담', '관광서비스'], ['한식 조리', '음식서비스'], ['제과·제빵', '음식서비스'], ['바리스타', '음식서비스'],
  ['회계 사무', '경영·회계·사무'], ['총무 사무', '경영·회계·사무'], ['물류 사무', '경영·회계·사무'],
  ['웹 개발', 'IT 개발'], ['앱 개발', 'IT 개발'], ['소프트웨어 테스트', 'IT 개발'],
  ['그래픽 디자인', '콘텐츠디자인'], ['영상 편집', '콘텐츠디자인'], ['웹 디자인', '콘텐츠디자인'],
].map(([name, category], i) => ({ id: `JOB-${pad(i + 1)}`, name, category }))

export const companies: (Company & { teacherId: string })[] = ([
  ['나래별호텔', '나래구 별빛로 12', '구본해', 2],
  ['도담여행사', '나래구 바람길 48', '채유림', 2],
  ['소담한상', '달무리구 맛길 15', '금나연', 2],
  ['별솔베이커리랩', '달무리구 밀알로 3', '봉선우', 2],
  ['모아둠회계지원', '해든구 중앙로 205', '진소라', 3],
  ['온새미물류센터', '해든구 항만길 90', '옥준서', 3],
  ['늘찬소프트', '솔바람구 기술로 7', '탁지훈', 4],
  ['하늬디자인랩', '솔바람구 그림길 31', '표은성', 5],
] as const).map(([name, addr, contact, t], i) => ({ id: `COM-${pad(i + 1)}`, name, address: `가상시 ${addr}`, contact, phone: `010-0000-${pad(1101 + i * 137, 4)}`, teacherId: `TCH-${pad(t)}` }))

/** 반마다 7명 */
const names = [
  '강도윤', '고은별', '권시우', '김나봄', '김태린', '나윤호', '노아인',
  '류건우', '문채원', '박가온', '박서린', '배준혁', '백하늘', '서진우',
  '이가은', '이도현', '이루다', '이수아', '임해솔', '장하람', '전은우',
  '성유나', '손지후', '송다빈', '신예준', '안소율', '양현서', '오시현',
  '우태경', '유단비', '윤재하', '정다온', '정세아', '조민결', '주아라',
  '지한결', '차유진', '최보민', '최윤슬', '하이준', '한라온', '한지유',
  '구슬아', '남도겸', '심예나', '채다솜', '허건', '홍서아', '황태오',
]
const girls = new Set(['채다솜', '고은별', '김나봄', '김태린', '문채원', '박서린', '성유나', '송다빈', '안소율', '유단비', '이가은', '이루다', '이수아', '정세아', '주아라', '차유진', '최윤슬', '한지유', '홍서아', '구슬아', '심예나', '노아인', '우태경'])

export const students: Student[] = names.map((name, i) => {
  const c = Math.floor(i / 7)
  return {
    id: `STU-${pad(i + 1)}`, name, gender: girls.has(name) ? '여' : '남', year: YEAR,
    number: `3${pad(c + 1, 2)}${pad((i % 7) + 1, 2)}`, classId: classes[c].id,
    special: i % 9 === 2 ? 'NCS반' : i % 11 === 5 ? '공무원반' : undefined,
  }
})

export const internships: Internship[] = []
export const returns: ReturnCase[] = []
export const employments: Employment[] = []
export const certificates: (Certificate & { issuer: string })[] = []

/** 반별 학생 순서에 맞춘 [기업, 직무] */
const options: [number, number][][] = [
  [[2, 2], [1, 1], [3, 3], [4, 4], [2, 2], [1, 1], [4, 5]],
  [[1, 1], [4, 5], [2, 2], [3, 3], [4, 4], [1, 1], [3, 3]],
  [[5, 6], [6, 8], [5, 6], [6, 7], [5, 7], [6, 8], [5, 6]],
  [[7, 9], [7, 11], [7, 10], [7, 9], [7, 9], [7, 11], [7, 9]],
  [[7, 10], [7, 9], [7, 11], [7, 9], [7, 10], [7, 9], [7, 11]],
  [[8, 12], [8, 13], [8, 14], [8, 12], [8, 13], [8, 12], [8, 14]],
  [[8, 13], [8, 12], [8, 14], [8, 13], [8, 12], [8, 14], [8, 12]],
]
/** A 실습 중, G 복교 뒤 다시 실습, R 복교, H 취업 전환, E 실습 종료, P 실습 예정, N 실습 전, J 일반 취업. 취업 전환 12명은 복교 8명보다 50% 많다. */
const plan = ['AAAAAHR', 'GAAHERH', 'AAAGHHJ', 'AAAGHEN', 'AAARHHP', 'AAAGHHN', 'AAARHEH']
const reasons = [
  ['직무 부적응', '배정된 업무가 전공과 달라 어려움을 느껴 상담 후 복교함.'],
  ['건강 문제', '장시간 서서 하는 작업으로 통증을 호소해 보호자와 협의 후 복교함.'],
  ['통근 어려움', '통근 시간이 길어 지속하기 어렵다고 판단함.'],
  ['진로 변경', '대학 진학으로 진로를 바꾸어 복교를 신청함.'],
]
const add = (i: number, k: number, start: string, len: number, end?: string) => {
  const c = Math.floor(i / 7)
  const [co, jb] = options[c][k % options[c].length]
  const last = end ?? TODAY
  const span = Math.max(0, (Date.parse(last) - Date.parse(start)) / 864e5)
  const it: Internship = {
    id: `INT-${pad(internships.length + 1)}`, studentId: students[i].id, companyId: `COM-${pad(co)}`, jobId: `JOB-${pad(jb)}`,
    teacherId: companies[co - 1].teacherId, visitTeacherId: classes[c].homeroomId,
    start, plannedEnd: addDays(start, len), actualEnd: end, days: Math.round((span * 5) / 7),
  }
  internships.push(it)
  return it
}
const comeBack = (it: Internship, date: string, c: number, again: boolean) =>
  returns.push({
    id: `RET-${pad(returns.length + 1)}`, internshipId: it.id, date, reason: reasons[c % 4][0], detail: reasons[c % 4][1], teacherId: classes[c].homeroomId,
    docs: [{ name: '복교 신청서', done: true }, { name: '보호자 확인서', done: again || c % 2 === 0 }, { name: '복교 관련 보고서', done: again }],
    followups: [
      { date: addDays(date, 2), kind: '상담', text: '복교 사유와 희망 진로 상담', state: '완료' },
      { date: addDays(date, 5), kind: '교육계획', text: '전공 실습실 보충 교육 4주 계획', state: again ? '완료' : '진행' },
      { date: addDays(date, 26), kind: '취업 준비', text: again ? '새 실습 기업 연결' : '이력서 정비와 모의 면접', state: again ? '완료' : '예정' },
    ],
  })

students.forEach((s, i) => {
  const c = Math.floor(i / 7), n = i % 7, kind = plan[c][n]
  if (kind === 'A') add(i, n, addDays('2026-10-05', n * 7 + c * 2), n === 0 && c % 2 === 0 ? 84 - c * 2 : n === 1 ? 88 : 110)
  else if (kind === 'R') { const it = add(i, n, '2026-09-28', 90); it.days = 28 + c; comeBack(it, addDays('2026-11-09', c * 4), c, false) }
  else if (kind === 'G') { const it = add(i, n, '2026-09-14', 90); it.days = 22 + c; comeBack(it, addDays('2026-10-15', c), c, true); add(i, n + 1, addDays('2026-11-16', c * 2), 90) }
  else if (kind === 'E') add(i, n, '2026-09-07', 92, addDays('2026-12-04', c))
  else if (kind === 'H') {
    const end = addDays('2026-12-01', c * 3 + n)
    const it = add(i, n, '2026-09-14', 90, end)
    employments.push({ id: `EMP-${pad(employments.length + 1)}`, studentId: s.id, companyId: it.companyId, jobId: it.jobId, date: addDays(end, 1), type: '정규직', internshipId: it.id })
  } else if (kind === 'P') add(i, n, '2027-01-04', 56)
  else if (kind === 'J') employments.push({ id: `EMP-${pad(employments.length + 1)}`, studentId: s.id, companyId: 'COM-000005', jobId: 'JOB-000006', date: '2026-12-14', type: '정규직' })
})

/** 직무 순서에 맞춘 자격증 */
const certs = [
  ...Array(2).fill(['호텔서비스사', '한국산업인력공단']), ['한식조리기능사', '한국산업인력공단'], ['제과기능사', '한국산업인력공단'], ['제과기능사', '한국산업인력공단'],
  ...Array(3).fill(['전산회계 1급', '한국세무사회']), ...Array(3).fill(['정보처리기능사', '한국산업인력공단']), ...Array(3).fill(['컴퓨터그래픽기능사', '한국산업인력공단']),
]
students.forEach((s, i) => {
  const cert = certs[options[Math.floor(i / 7)][i % 7][1] - 1]
  if (i % 4 !== 3) certificates.push({ id: `CRT-${pad(certificates.length + 1)}`, studentId: s.id, name: cert[0], issuer: cert[1], date: addDays('2026-04-17', (i % 5) * 21) })
  if (i % 5 === 0) certificates.push({ id: `CRT-${pad(certificates.length + 1)}`, studentId: s.id, name: '컴퓨터활용능력 2급', issuer: '대한상공회의소', date: addDays('2025-11-08', i) })
})

/** 같은 기업·같은 시작 주의 학생이 한 부에 함께 있을 수 있다. 일부는 일부러 비워 두었다. */
export const agreements: (Agreement & { date: string })[] = internships.filter((_, i) => i % 9 !== 4).map((it, i) => ({
  id: `AGR-${pad(i + 1)}`, internshipIds: [it.id], fileName: `협약서_${students.find((s) => s.id === it.studentId)!.number}.pdf`, date: addDays(it.start, -5),
}))

const works = ['지시받은 작업 순서를 정확히 지키고 있음.', '기본 업무를 스스로 처리하며 질문이 구체적임.', '작업 속도는 느리지만 실수가 줄고 있음.', '출근 시간을 잘 지키고 정리 정돈이 좋음.']
const adapts = ['동료와 점심을 함께하며 잘 어울림.', '초반의 긴장이 풀리고 표정이 밝아짐.', '담당 사원에게 도움을 편하게 요청함.', '통근에는 적응했으나 저녁에 피로를 느낌.']
const talks = ['담당자가 안전교육 이수와 근무 시간을 확인해 줌. 다음 달부터 업무 범위를 조금 넓힐 계획.', '성실성에 만족하며 실습 종료 후 채용을 검토하고 있음.', '업무 숙련도는 보통이나 태도가 좋다는 의견. 업무 용어 보충을 요청함.']

export const demoVisits: Visit[] = []
{
  const groups = new Map<string, Internship[]>()
  internships.forEach((it, i) => {
    if (it.start > TODAY || (it.actualEnd === undefined && i % 5 === 1) || (!it.actualEnd && i % 7 === 3)) return
    const key = `${it.companyId}|${it.visitTeacherId}|${it.start < '2026-10-01' ? 'a' : 'b'}`
    groups.set(key, [...(groups.get(key) ?? []), it])
  })
  let v = 0
  for (const list of groups.values()) {
    const early = list[0].start < '2026-10-01'
    const date = addDays(early ? '2026-10-06' : '2026-12-07', (v * 5) % 16)
    const members = list.filter((it) => it.start <= date && !returns.some((r) => r.internshipId === it.id && r.date < date))
    if (!members.length) continue
    demoVisits.push({
      id: `VIS-${pad(++v)}`, companyId: list[0].companyId, date, teacherId: list[0].visitTeacherId, method: '기업 방문', interview: talks[v % 3],
      students: members.map((it, j) => ({
        internshipId: it.id, work: works[(v + j) % 4], adapt: adapts[(v * 2 + j) % 4], note: '', followup: (v + j) % 4 === 0 ? '2주 뒤 전화로 피로도 확인' : '',
        submittedAt: !early && (v + j) % 4 === 1 ? undefined : addDays(date, 1), confirmedAt: early || (v + j) % 3 === 0 ? addDays(date, 2) : undefined,
      })),
    })
  }
  // 시연 순서에 쓰는 두 학생: 강도윤은 보고서를 올려 볼 수 있게 미제출, 김태린은 관리자가 아직 읽지 않은 상태
  const who = (s: { internshipId: string }) => students.find((x) => x.id === internships.find((i) => i.id === s.internshipId)!.studentId)!.name
  demoVisits.forEach((x) => x.students.forEach((s) => {
    if (who(s) === '강도윤') s.submittedAt = undefined
    if (who(s) === '김태린') {
      // 함께 넣어 둔 보고서 서식(samples/reports)과 같은 내용
      s.work = '여행 일정표를 정확히 입력하며, 예약 서류를 검토한 뒤 빠진 항목을 스스로 확인함.'
      s.adapt = '동료와 원활하게 소통하고 출근 시간을 잘 지킴.'
      s.followup = '고객 응대 표현 보충 자료를 전달함.'
      s.submittedAt = addDays(x.date, 1); s.confirmedAt = undefined
    }
  }))
  demoVisits.forEach((x) => x.students.forEach((s) => { if (!s.submittedAt) s.confirmedAt = undefined }))
}
