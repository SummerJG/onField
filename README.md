# onField

특성화고 현장실습·취업 통합 관리 시스템의 시연판입니다. 학생 자료 없이 시작하며, 엑셀을 올리거나 직접 입력하면 화면이 채워집니다. 올린 내용은 사용 중인 브라우저에만 저장됩니다.

- 기획안: [docs/01-planning.md](docs/01-planning.md)
- 데이터베이스 설계: [docs/02-database.md](docs/02-database.md)
- 디자인 기준: [docs/03-design.md](docs/03-design.md)

## 체험 방법

1. 관리자 체험용 계정으로 들어갑니다.
2. '학생 등록'에서 `samples/example-students.xlsx`와 `samples/photos`의 사진을 올리거나 '예시 파일 불러오기'를 누릅니다.
3. 내용을 확인하고 적용합니다.

예시 파일의 학생, 교사, 기업은 모두 가상입니다. `npm run sample`로 다시 만들 수 있습니다.

## 실행

```
npm install
npm run dev
```

`npm run build`는 배포용 파일을 `dist/`에 만듭니다.

## 체험용 계정

| 권한 | 이메일 |
|---|---|
| 관리자 | admin@onfield.example |
| 교사 | teacher@onfield.example |

## 현재 상태

- 완성: 로그인·회원가입·승인, 학생 등록(엑셀·직접 입력·사진), 학생 엑셀 내려받기, 대시보드, 학생 목록·상세, 순회지도 기록
- 예정: 기업 상세, 복교 처리, 협약서 업로드, 보고서

로그인은 화면 흐름을 보여주는 시연 기능이며 정보를 보호하지 않습니다. 실제 학생 정보를 넣지 마세요.
