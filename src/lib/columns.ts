/** 학생 명단 엑셀의 열. 순서와 이름이 양식, 예시 파일, 내보내기에 함께 쓰인다. */
export interface Column { key: string; header: string; alias?: string[]; width?: number; date?: boolean; help: string }

export const STUDENT_SHEET = '학생 명단'
export const VISIT_SHEET = '순회지도'
export const GUIDE_SHEET = '작성 안내'

export const columns: Column[] = [
  { key: 'year', header: '학년도', width: 8, help: '필수. 예: 2026' },
  { key: 'department', header: '학과', alias: ['학과명', '소속학과'], width: 14, help: '필수' },
  { key: 'grade', header: '학년', width: 6, help: '비우면 3학년' },
  { key: 'room', header: '반', alias: ['학급'], width: 6, help: '필수. 숫자만' },
  { key: 'number', header: '학번', width: 9, help: '필수. 같은 학년도 안에서 학생을 구분하는 번호. 실습을 여러 번 했다면 같은 학번으로 줄을 추가' },
  { key: 'name', header: '이름', alias: ['성명', '학생명'], width: 10, help: '필수' },
  { key: 'gender', header: '성별', width: 6, help: '필수. 남 또는 여' },
  { key: 'special', header: '특별반', width: 10, help: '예: NCS반, 공무원반' },
  { key: 'certs', header: '보유 자격증', alias: ['자격증', '자격증명', '자격증취득'], width: 44, help: '여러 개는 쉼표로 구분. 취득일은 괄호 안에. 예: 전산회계 1급(2026-05-08), 컴퓨터활용능력 2급' },
  { key: 'status', header: '실습 상태', alias: ['상태', '현장실습상태', '현장실습여부'], width: 13, help: '현장실습 전, 실습 예정, 현장실습 중, 실습 종료, 복교, 취업 전환. 비워도 날짜로 계산됨' },
  { key: 'company', header: '기업명', alias: ['기업', '실습기업', '회사명', '업체명'], width: 16, help: '실습을 했다면 필수' },
  { key: 'address', header: '실습 장소', alias: ['기업주소', '주소', '현장실습장소'], width: 24, help: '' },
  { key: 'contact', header: '기업 담당자', alias: ['담당자'], width: 11, help: '' },
  { key: 'phone', header: '담당자 연락처', alias: ['연락처'], width: 15, help: '' },
  { key: 'job', header: '직무', alias: ['현장실습직무', '직무명'], width: 14, help: '' },
  { key: 'category', header: '직무 분류', width: 16, help: '예: 경영·회계·사무. 비우면 직무와 같음' },
  { key: 'teacher', header: '담당교사', width: 10, help: '회원 이름과 같으면 담당 학생으로 연결됨' },
  { key: 'visitTeacher', header: '순회지도 교사', alias: ['담임', '담임교사'], width: 13, help: '비우면 담당교사와 같음' },
  { key: 'start', header: '실습 시작일', alias: ['시작일', '현장실습시작일'], width: 13, date: true, help: '실습을 했다면 필수. 예: 2026-10-05' },
  { key: 'plannedEnd', header: '예정 종료일', alias: ['종료예정일'], width: 13, date: true, help: '실습을 했다면 필수' },
  { key: 'actualEnd', header: '실제 종료일', alias: ['종료일'], width: 13, date: true, help: '실습 종료, 취업 전환일 때' },
  { key: 'days', header: '출석일수', alias: ['실제출석일수'], width: 9, help: '숫자만' },
  { key: 'agreement', header: '협약서', alias: ['현장실습협약서'], width: 9, help: '제출 또는 미제출' },
  { key: 'returnDate', header: '복교일', alias: ['실제복교일'], width: 13, date: true, help: '복교했다면 필수' },
  { key: 'returnReason', header: '복교 사유', width: 14, help: '' },
  { key: 'returnDocs', header: '복교 제출 서류', width: 34, help: '받은 서류만 쉼표로 구분' },
  { key: 'hireDate', header: '취업일', alias: ['취업전환일'], width: 13, date: true, help: '취업했다면 필수. 실습 시작일이 비어 있으면 일반 취업으로 처리' },
  { key: 'hireType', header: '취업 형태', width: 10, help: '예: 정규직' },
  { key: 'note', header: '특이사항', alias: ['비고', '기타'], width: 26, help: '' },
]
export const visitColumns: Column[] = [
  { key: 'year', header: '학년도', width: 8, help: '필수' },
  { key: 'number', header: '학번', width: 9, help: '필수. 학생 명단에 있는 학번' },
  { key: 'date', header: '방문일', alias: ['방문일자'], width: 13, date: true, help: '필수. 실습 기간 안의 날짜' },
  { key: 'teacher', header: '방문 교사', width: 10, help: '필수' },
  { key: 'method', header: '지도 방식', width: 11, help: '' },
  { key: 'interview', header: '기업 면담 내용', alias: ['기업면담'], width: 40, help: '' },
  { key: 'work', header: '근무 상황', alias: ['학생근무상황'], width: 34, help: '' },
  { key: 'adapt', header: '적응 현황', alias: ['학생적응현황'], width: 34, help: '' },
  { key: 'note', header: '특이사항', width: 20, help: '' },
  { key: 'followup', header: '후속 조치', width: 26, help: '' },
  { key: 'submitted', header: '보고서 제출일', width: 13, date: true, help: '비우면 미제출' },
  { key: 'confirmed', header: '보고서 확인일', width: 13, date: true, help: '비우면 확인 전' },
]
/** 학교에서 쓰는 실제 서류 이름이 정해지면 바꾼다. */
export const RETURN_DOCS = ['복교 신청서', '보호자 확인서', '복교 관련 보고서']

export type Row = Record<string, string | number | undefined>
/** write-excel-file 형식의 시트. 브라우저와 예시 파일 생성 스크립트가 같이 쓴다. */
export function sheetOf(name: string, cols: Column[], rows: Row[]) {
  const head = cols.map((c) => ({ value: c.header, fontWeight: 'bold' as const, backgroundColor: '#E8EEFB', textColor: '#1B2D55', height: 24, alignVertical: 'center' as const }))
  const body = rows.map((r) => cols.map((c) => {
    const v = r[c.key]
    if (v === undefined || v === '') return null
    return c.date ? { value: new Date(`${v}T00:00:00Z`), type: Date, format: 'yyyy-mm-dd' } : { value: String(v), type: String }
  }))
  return { sheet: name, data: [head, ...body], columns: cols.map((c) => ({ width: c.width ?? 12 })), stickyRowsCount: 1 }
}
export function guideSheet(today: string) {
  const b = (value: string) => ({ value, fontWeight: 'bold' as const, wrap: true, alignVertical: 'top' as const })
  const t = (value: string) => ({ value, wrap: true, alignVertical: 'top' as const })
  return {
    sheet: GUIDE_SHEET, columns: [{ width: 20 }, { width: 80 }],
    data: [
      [b('ON FIELD 엑셀 양식'), t(`'${STUDENT_SHEET}' 시트를 채워 올리세요. '${VISIT_SHEET}' 시트는 비워 두어도 됩니다.`)],
      [b('기준일'), today ? { value: new Date(`${today}T00:00:00Z`), type: Date, format: 'yyyy-mm-dd', align: 'left' as const } : null],
      [null, t('기준일을 적으면 그 날짜로 실습 상태를 계산합니다. 비우면 오늘 날짜를 씁니다.')],
      [null, null],
      [b(`${STUDENT_SHEET} 열`), b('설명')], ...columns.map((c) => [t(c.header), t(c.help)]),
      [null, null],
      [b(`${VISIT_SHEET} 열`), b('설명')], ...visitColumns.map((c) => [t(c.header), t(c.help)]),
    ],
  }
}
