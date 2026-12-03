---
id: BFF-REQ-038
feature: F009
area: bff
kind: API
title: "투자 > 거래 · 리스크 > 화면 API 정의 · 연동"
priority: high
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-coach.md
---

## Summary

거래 기록, 매매 계획, 거래 크기 계산, 위험 한도, 내 매매 돌아보기 API를 정의한다.

계산은 서버가 하고 BFF는 값을 확인해 옮긴다. 주문 기능은 없다. 이미 한 거래를 적는 곳이다.

## API Specs

모두 `/api/app/coach` 아래이고 로그인이 필요하다.

| API | 설명 | FR |
|---|---|---|
| `POST /size-check` | 거래 크기 계산. `symbol` · `side` · `quantity` · `price` · `stopPrice` · `winRate` · `payoffRatio` · `hasPlan` | FR-1 · FR-9 |
| `GET` · `PUT /risk-budget` | 위험 한도와 현재 상태 | FR-2 |
| `GET` · `POST /plans`, `PATCH /plans/:id` | 매매 계획 | FR-3 |
| `POST /trades` | 거래와 계획을 한 번에 기록. `assetType`은 `crypto` · `kr_stock` | FR-4 · FR-12 |
| `GET /mirror` | 내 매매 습관 | FR-7 · FR-11 · FR-13 |
| `GET /outcomes?limit=` · `PUT /outcomes/:id/tags` | 거래 결과와 태그 확정. `limit` 1~100, 태그 8개까지 각 1~20자 | FR-8 |
| `GET /review/monthly?month=` | 월간 돌아보기. `YYYY-MM` | FR-10 |

- `GET` · `PATCH /api/app/ai-coach/profile`은 `hidePurchasePrice`를 전달한다. 없으면 `false`다. (FR-6)

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 종목, id, 월, 태그 모양이 틀림. 보유 수량 부족 |
| 409 | 연결된 계획의 손절가를 바꾸려 함 |

## API Integration

### 1. 요청 조건

| API | 최대 대기 | 다시 시도 |
|---|---|---|
| 크기 계산 | 0.8초 | 안 함. 다음 입력이 곧 새 요청이다 |
| 위험 한도 읽기 | 0.8초 | 한 번 |
| 매매 습관, 월간 돌아보기 | 1.5초 | 한 번 |
| 저장 | - | 안 함 |

### 2. 거래와 계획 기록 (FR-4 · FR-12)

| 상황 | 결과 |
|---|---|
| 거래 저장 실패 | 오류를 그대로 돌려준다 |
| 거래는 됐고 계획만 실패 | 거래를 남기고 `plan.status: "unavailable"` |
| 계획 항목이 없음 | 거래만 저장한다 |
| 체크리스트만 있음 | 계획을 만들지 않는다 |

- 계획 수량(`plannedQuantity`)은 보내지 않는다. 거래 수량을 넣으면 '크기 초과' 판정이 항상 틀린다.

### 3. 응답 → 화면 매핑 (FR-5 · FR-11 · FR-14)

- 숫자 자리가 숫자가 아니면 `null`이다. 0으로 채우지 않는다.
- 서버의 문자열 소수는 숫자로 읽는다.
- 모르는 한도 상태는 `insufficient_data`다.
- 값이 없는데 `ok`면 `insufficient_data`로 낮춘다.
- 깨진 항목은 그 줄이나 그 영역만 뺀다. 나머지는 보여준다.
- 연속 기록(`streak`)과 시간대(`timing`)는 서버가 안 주면 `null`이다.
- 시간대와 요일은 정해진 순서로 펴고 빈 곳은 0건으로 채운다.
- 한도 응답에는 자산별 흔들림 몫(`contributions`)과 나빴던 날 평균(`tail`)이 있고, 값이 하나라도 비면 `null`이다.
- 주문 기능이 있다고 말하는 응답(`orderExecution`이 `false`가 아님)은 옮기지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 읽기와 크기 계산의 5xx, 시간 초과, 모양이 틀림 | 200 `unavailable` |
| 4xx | 그대로 |
| 저장 실패 | 오류 그대로. 저장된 것처럼 보이지 않게 한다 |

## Changelog

- 관련 문서: `SRV-REQ-038` · `FE-REQ-039` · `BFF-REQ-040`(국내 주식) · F009 FR-26(흔들림 몫) · `SRV-REQ-038` FR-9c · FR-9e · FR-10a~10e · FR-14a
- 구현: `services/app-trade-risk.service.ts` · `trade-risk.viewmodel.ts` · `app-behavior-mirror.service.ts` · `behavior-mirror.viewmodel.ts` · `monthly-review.viewmodel.ts` · `@repo/core/coach`
  - 거래와 계획을 BFF 가 순서대로 부른다. 서버에 합친 API 가 생기면 지운다
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `bff/src/rest/controllers/behavior-mirror.controller.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `bff/src/services/app-behavior-mirror.service.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 파일만 걸침 — `packages/domain-invest/src/features/record-transaction/api/recordTransactionApi.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 1개(경로 이동 내용 무변경 0 · 수정 1 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- **2026-10-30**: F004 슬라이스 18 — 변경 없음. `@repo/core` `CoachProfileSettings` 에 `defaultMode` · `panicSellWindowHours` 를 더했다(BFF 가 이미 주던 필드). `CoachProfileUpdate` 신설
- **2026-10-29**: FR-14 — 흔들림 몫 · 나빴던 날 평균 통과(`RiskContributionView` · `TailLossView`, `@repo/core` 같은 모양). 근거 `SRV-REQ-038` FR-17
- **2026-10-29**: 전수 조사 — FR-2 "게이지 3" 정정
- **2026-10-29**: F009 슬라이스 10(FR-27 매입가 숨김 화면) — 변경 없음. 프로필 `hidePurchasePrice` 통과(S3)를 웹이 처음 읽는다(`GET · PATCH /api/app/ai-coach/profile`)
- **2026-10-26**: F011 7f 후속 — 월간 복기 `ipsDeviation.scope` 통과(모르면 `asset_type`)
- **2026-10-26**: F011 7f — 월간 복기(FR-10) 뷰모델 `assetType` · 서비스 `getMonthlyReview(…, assetType)` 경로 분기 · Brier 빗나간 사례 `name`(미러는 `null`)
- **2026-10-26**: F011 7d 실데이터 수정 — `toDecisionOutcomeViewModel` `name` · `logoUrl` 통과
- **2026-10-26**: F011 슬라이스 7e — `toRiskBudgetViewModel` `gauges.portfolioVolatility`(`BFF-REQ-040` FR-25)
- **2026-10-26**: F011 슬라이스 7d 후속 — `toAdherenceView` 를 빼 코인 · 국내 미러가 같이 쓴다(코인 출력 그대로) · `listOutcomes(…, assetType)` · 컨트롤러 `assetType` 검증
- **2026-10-26**: F011 슬라이스 7d — `AppBehaviorMirrorService.getKrMirror` · 컨트롤러 `krMirror` · 경로 `/mirror/kr-stock`(`BFF-REQ-040` FR-24). 뷰모델은 새 파일 `kr-behavior-mirror.viewmodel` — 코인 `toMetric` · 계약 에러 재사용. 코인 미러 무변경
- **2026-10-26**: F011 슬라이스 7c — `toSizeCheckViewModel` `assumptions.sellTaxRate`(`BFF-REQ-040` FR-23). 코인은 `null`
- **2026-10-26**: F011 슬라이스 7 — `toSizeCheckViewModel` 에 `gapScenarios`(`BFF-REQ-040` FR-20). 코인은 `null`
- **2026-10-08**: F011 슬라이스 3b — `POST /trades` 가 `assetType`(`crypto` · `kr_stock`, 없으면 crypto)을 받아 서버로 · 모르는 값 400 · 국내 주식 + 계획 400(코치 계획 연결이 코인 원장만 본다) · 거래 응답 `RecordedTransactionView.assetType`(계약 검사). 사이즈 계산 · 리스크 예산 무변경(국내 주식은 화면이 부르지 않는다). 근거 `BFF-REQ-040` FR-15 · `reports/checklists/BFF-REQ-038.md` §F011 3b
- **2026-10-08**: F011 슬라이스 4 — 국내 주식 거래 + 계획 400 해제(서버 계획 연결이 국내 주식 거래를 받는다). 사이즈 계산 요청은 그대로 — 자산군 · 수수료는 서버가 시세로 고른다. 근거 `BFF-REQ-040` FR-19
- **2026-09-27**: 슬라이스 5 FR-7(미러) · FR-8(결과 · 태그 확정) · FR-9(size-check `behavior` · `hasPlan`). 근거 `reports/checklists/BFF-REQ-038.md` §슬라이스 5
- **2026-09-27**: 슬라이스 6 FR-10(월간 복기) · FR-11(Brier · 체크리스트 · 시나리오 · 한 종목 상한) · FR-12(프리모템 · 체크리스트 기록). 새 경로 1. 근거 `reports/checklists/BFF-REQ-038.md` §슬라이스 6
- **2026-09-27**: 슬라이스 7 FR-13(미러 `streak` · `timing`). 새 경로 없음. 근거 `reports/checklists/BFF-REQ-038.md` §슬라이스 7
- **2026-09-24**: 신설 · FR-1~6 구현. 근거 `reports/checklists/BFF-REQ-038.md`
