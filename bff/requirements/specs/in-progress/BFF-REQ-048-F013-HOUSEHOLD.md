---
id: BFF-REQ-048
feature: F013
area: bff
kind: API
title: "가계부 > 화면 API 정의 · 연동"
priority: high
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-046-F013-HOUSEHOLD.md
---

## Summary

가계부 화면의 API(`/api/app/household`)를 정의한다.

숫자와 판정은 서버 값 그대로다. 문자 원문처럼 민감한 내용은 로그에 남기지 않는다.

## API Specs

| 묶음 | API | FR |
|---|---|---|
| 입력 | `POST /expenses`, `/expenses/batch`, `/parse`, `GET /goal-clock?amount=` | FR-1 · FR-2 · FR-5 |
| 월 화면 | `GET /month/:ym` | FR-3 |
| 템플릿, 예산, 예정, 마감 | 템플릿, `PUT /budget`, 예정 확인과 건너뛰기, 마감 | FR-4 |
| 감정, 근무, 안 쓴 날 | `/expenses/:id/feeling`, `/settings/work-hours`, `/no-spend/:date` | FR-4 |
| 챌린지 | `/challenges`, `/challenge-savings/:id`, `/challenge-savings/:id/contribute` | FR-4 |
| 고정비, 분류 | `/fixed-costs/hide` · `/show`, `/categories` | FR-4 |
| 이야기 카드 | `GET /story/:period` | FR-4 |
| 리볼빙, 사람 장부 | 목록, 적기, 고치기, 끝내기, 지우기 | FR-4 |

#### 월 화면 (FR-3)

봉투, 월말 예상, 지난달 적중, 지출 목록, 리뷰, 달력(`calendar`), 감정, 근무 시간, 예정, 할부, 마감, 고정비 후보, 분류, 리볼빙 띠, `coverage`

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

## API Integration

### 1. 요청 조건 (FR-2)

- 문자 원문, 감정, 급여는 로그와 오류 보고에 남기지 않는다.
- 월, 분류 키, id는 경로에 넣기 전에 인코딩한다. 한글 가맹점 키는 본문으로 보낸다.

### 2. 저장 (FR-1 · FR-5)

| 상황 | 결과 |
|---|---|
| 저장 성공 | 목표 시계 한 줄과 봉투 잔액을 함께 준다 |
| 목표 시계가 0.3초 넘음 | `pending`. 화면이 다시 묻는다 |
| 저장 실패 | 서버 4xx 그대로. 입력값은 화면이 보존한다 |

- 금액은 서버가 준 합계를 쓰고 BFF는 더하지 않는다.

### 3. 모은 돈 보태기

1. 가계부에서 금액과 날짜를 읽는다. 화면이 보낸 금액은 쓰지 않는다.
2. 저축에 넣는다. 같은 기록은 한 번만 들어간다.
3. 가계부에 보탰다고 표시한다.

| 상황 | 결과 |
|---|---|
| 저축이 거절 | 가계부를 부르지 않는다 |
| 목표를 고르지 않음 | 400. 서버를 부르지 않는다 |
| 챌린지 목록 중 저축 실패 | `goals: null`. 목록은 보여준다 |

## Changelog

- 관련 문서: `SRV-REQ-046` · `FEATURE-013` · `bff-architecture.md` §5 · `BFF-REQ-046` · 루트 `MONEY-S1-household-entry` ~ `S1h` 슬라이스 · 서버 FR-11(공제)은 BFF 몫이 없다
- 구현: `services/app-household.service.ts` · `rest/routes/household.routes.ts`(경로 48) · error middleware
  - 커밋: S1a `b162ac6f` · S1b `c3b799fd` · S1c `53d91b5c` · S1d `22b71577` · S1e `0ce2a356` · S1f `d6085b85` · S1g `05c5d19c` · S1h `c7843c5a`
  - 앱의 오프라인 입력 대기열은 앱 폐기(`ADR-012`)로 없다
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-20**: `BFF-REQ-046` FR-12 홈 카드 미리보기(`feat/fe-req-048-home-card-preview`)가 이 REQ 파일을 걸침 — `appHouseholdService.month` 에 선택 `timeout` 인자(기본값 그대로 — 홈 미리보기 예산 600ms 용). 경로 · 응답 무변경. 루트 `requirements/specs/in-progress/F000-home-dashboard-slice.md`
- **2026-11-19**: 파일만 걸침(`feat/f006-pc-panel-grid`) — 오류 미들웨어 시험 파일에 413 한 블록(본문 너무 큼). 이 REQ 동작 무변경
- **2026-11-19**: F003 v2 순서 3(`feat/f003-v2-s3-plan-screen`, 루트 `F003-v2-s3-plan-screen-slice.md`)이 이 REQ 의 파일을 걸침 — error middleware 가 서버 4xx 의 `field` · `min` · `max` · `unit` · `asset` · `currentWeek` 를 정해진 이름 · 형식만 옮긴다(시험 1 더함). 이 REQ 의 FR 은 그대로
- **2026-11-18**: FR-3 이어서(O4) — 월 화면 `coverage`(`HouseholdCoverageVM`) · `coverageReason`. 가공 0. 루트 `requirements/specs/in-progress/MONEY-O4-personal-projection-scoring-slice.md`
- **2026-11-11**: F017 v2 단계 3(`feat/f017-s3-explain-always`) — 오류 미들웨어 테스트의 표본 코드 `explain_busy` → `busy`(그 코드를 내던 즉석 해설 경로가 사라짐 — 동작 변경 0)
- **2026-11-05**: 가계부 S1f — 내 분류 경로 4 · 월 화면 `categories` · 예산 `salaryShare` 계약(`d6085b85`). 테스트 +1(전체 367)
- **2026-11-05**: 가계부 S1g — 이야기 카드 경로 · `HouseholdStoryVM` 계약(`05c5d19c`). 테스트 +1(전체 368) · FR-4 전부 닫힘
- **2026-11-05**: 정정 — 앞 줄 "FR-4 전부 닫힘"은 틀렸다: 사람 장부 경로(FR-4) · 리볼빙 띠 칸(FR-3)이 S1h 에 남는다(서버 FR-14 · FR-10, FE FR-8 의 짝). FR 표 두 줄에 적음
- **2026-11-05**: 가계부 S1h — 리볼빙 경로 4 · 사람 장부 경로 6 · 월 `revolving` 칸 계약(`c7843c5a`). 테스트 +1(전체 369) · FR-3 · 4 닫힘
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 파일만 걸침 — `packages/domain-household/src/entities/household/api/householdApi.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- **2026-11-04**: 가계부 S1a — in-progress(`b162ac6f`). FR-1 · 2 · 5 done · 3 · 4 일부. 수용 기준 2/2
- **2026-11-04**: 리뷰 반영 — BFF 변경 0. 남긴 것: `within` 시간 상한이 홈 서비스와 두 벌 · axios 타임아웃과 이중(회고)
- **2026-11-04**: 가계부 S1a — 이 REQ 계약을 화면 쪽에서 읽는 파일(`householdApi.ts` · `types.ts`)이 엔티티 이름 변경으로 옮겨졌다(`b147221e`, 계약 변경 0)
- **2026-11-04**: 가계부 S1b — 템플릿 · 예정 확인 · 마감 경로 · 월 화면 새 칸(`c3b799fd`). 테스트 +2(서비스 7)
- **2026-11-04**: 가계부 S1c — 감정 · 노동시간 · 안 쓴 날 경로 · 월 화면 새 칸(`53d91b5c`). 테스트 +1(전체 363) · 조회 예산 주석 "월 화면 16회"
- **2026-11-04**: 가계부 S1d — 챌린지 경로 8 · 보태기 순서 · 달력 한 날 칸(`22b71577`). 테스트 +2(전체 365)
- **2026-11-04**: 가계부 S1e — 고정비 숨기기 · 되돌리기 경로 2 · 월 화면 `fixedCosts` · `typicalAmount` 계약(`0ce2a356`). 테스트 +1(전체 366)
- **2026-10-30**: 신규(to-do)
