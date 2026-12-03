---
id: BFF-REQ-047
feature: F012
area: bff
kind: API
title: "저축 > 화면 API 정의 · 연동"
priority: high
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-045-F012-SAVINGS.md
---

## Summary

저축 화면의 API(`/api/app/savings`)를 정의한다.

숫자는 서버 값 그대로이고 BFF는 문장을 만들지 않는다. 함께 모으기(공동 목표)는 아직 없다.

## API Specs

| API | 설명 | FR |
|---|---|---|
| `GET /goals` | 목표 목록. 진척, 이정표, 장면 단계, 도장 수, 단위 환산 한 줄 | FR-1 |
| `GET /goals/:id` | 상세. 도달 예상 구간(`projection`)과 적중 이력 또는 이유, 놓친 달, 오늘 돈(`todayMoney`) | FR-2 |
| `GET /overview` | 목록 위 요약 | - |
| `POST /goals` · `/goals/:id/deposits` · `/deposits/split` | 만들기, 넣기, 나눠 넣기. 갱신된 값을 돌려준다 | FR-3 |
| `POST /simulate` · `PUT /goals/plans` | 목표별 변화 미리 보기(저장 안 함)와 확정 | FR-4 |
| `GET /templates` | 템플릿과 기준선. 확인 안 된 기준선은 `null`과 이유 | FR-5 |
| `POST /calculate` | 저축 계산 | - |
| `POST /goals/:id/emergency-compare` | 비상금과 대출 비교 | - |
| `POST` · `DELETE /goals/:id/units[/:unitId]` | 단위 환산 | - |

- 함께 모으기의 초대와 반응 API는 만들지 않았다. (FR-6)
- 옛 `/api/goals`는 410 `ENDPOINT_RETIRED`다. (FR-7)

## API Integration

### 1. 요청 조건

| 종류 | 최대 대기 |
|---|---|
| 미리 보기 | 2초 |
| 저장 | 5초, 다시 시도 안 함 |

- 서버의 저축 서비스로 보낸다(`/savings`).
- 가계부 저장과 홈 카드가 같은 서비스 함수를 쓴다.

### 2. 응답 → 화면 매핑 (FR-3 · FR-8)

- 모든 값은 서버 그대로다. 문장 대신 문구 키만 넘긴다.
- 장면이 한 단계 움직였는지는 화면이 저장해 둔 이전 `scene.step`과 비교한다.

### 3. Empty / Error

| 상황 | 결과 |
|---|---|
| 예상 구간이나 놓친 달 계산 실패 | `degraded: true`와 `degradedReasons`, 계획대로 갈 때의 값 |
| 서버 전체 실패 | 상태 코드 그대로 |

## Changelog

- 관련 문서: `SRV-REQ-045` · `BFF-REQ-046` · `FE-REQ-060` · `FC-REQ-024`
- 구현: `services/app-savings.service.ts` · `app-savings.test.ts` · `config/server-routes.json` · `rest/middleware/gone.middleware.ts`
  - 이전: FR-3 에 `sceneStepBefore/After` 필드를 두려 했다
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-20**: `BFF-REQ-046` FR-12 홈 카드 미리보기(`feat/fe-req-048-home-card-preview`)가 이 REQ 파일을 걸침 — `appSavingsService.goals` 에 선택 `timeout` 인자(기본값 그대로 — 홈 미리보기 예산 600ms 용). 경로 · 응답 무변경. 루트 `requirements/specs/in-progress/F000-home-dashboard-slice.md`
- **2026-11-19**: 목록 요약 띠 `GET /api/app/savings/overview` → 서버 `/savings/overview`(`SRV-REQ-045` FR-20) — 가공 0 · 그대로 전달(`SavingsOverviewVM`). `FE-REQ-060` 2단계. 루트 `requirements/specs/in-progress/MONEY-desktop-savings-slice.md`
- **2026-11-18**: FR-2 이어서(O4) — 서버 새 칸 타입: `projection.track`(`SavingsTrackVM`) · 상세 `todayMoney`(`SavingsTodayMoneyVM`). 가공 0 · 그대로 전달. 루트 `requirements/specs/in-progress/MONEY-O4-personal-projection-scoring-slice.md`
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 파일만 걸침 — `packages/domain-savings/src/entities/goal/api/goalApi.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — `appSavingsService.goalClock`(가계부 저장 응답이 부른다 — 금액은 가계부 `savedTotal` 문자열 그대로)(`b162ac6f`)
- **2026-11-03**: in-progress — S1a `3e5e0d42`(BREAKING `/api/goals*` 410) · `b1c8ad67`(`progressRatio`). FR-1 · 2 · 5 · 7 · 8 done, FR-3 부분. 수용 기준 1/2
- **2026-11-03**: 수용 기준 2 닫음(`2c998117` — 구간 실패 → `degraded` + 계획값). 2/2
- **2026-11-03**: `c82be47c` — 계약: `projection.issuedAt` 제거 · 이정표 상태 `reached` 추가(BFF 타입). 전달만
- **2026-11-03**: MONEY-S1a — `c60f5bfb` — 웹 `domain-savings` 의 조회 · 타입 파일이 이 계약(`/api/app/savings/*` 뷰모델)을 소비한다. BFF 무변경
- **2026-11-03**: MONEY-S1b — `f4deeee6` FR-3 · 4 done(경로 5 중계 · 테스트 +1) · `ca1fcb11` 기한 판정 · 단위 상한 칸 타입. FR-3 `sceneStepBefore/After` 정정(만들지 않음)
- **2026-11-03**: MONEY-S1b 셸 경유 실측 — `73973f79` 비상시 `loan.lastPayment` 타입. 전달만
- **2026-11-03**: MONEY-S1b 리뷰 — `96378139` 대출 칸 모양 first/rest · `loan` null + `loanReason`(옛 `lastPayment` 대체 — 같은 브랜치 안이라 소비처는 웹 하나). 전달만
- **2026-11-03**: MONEY-S1b 리뷰 3차 — `520b4d8f` 대출 칸 빈 응답(`loan: null`) 전달 테스트. 테스트 353
- **2026-11-03**: MONEY-S1b 리뷰 6차 — `6395cf82` 이유 값 주석에 `not_reachable`. 전달만
- **2026-11-03**: MONEY-S1b 리뷰 9차 — `b10c9a74` 상세 응답 최상위 `degraded` · `degradedReasons`(구간 + 놓친 달) 타입. 전달만
- **2026-10-30**: 신규(to-do)
