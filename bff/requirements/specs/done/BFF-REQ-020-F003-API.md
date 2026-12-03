---
id: BFF-REQ-020
feature: F003
area: bff
kind: API
title: "투자 > 밴드 적립 > 화면 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, bff, plan]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

적립 계획 화면이 쓰는 API 다섯 개(`/api/app/plan`)를 정의한다.

자산은 비트코인(`btc`)과 코스피(`kospi`) 두 가지다. 금액은 모두 서버가 계산한 값이다.

## API Specs

### 이번 주 계획 (FR-1~11)

```
GET /api/app/plan/weekly
```

| 필드 | 설명 |
|---|---|
| `weekOf` · `configured` · `totalKrw` | 주 시작일(한국 시간 월요일), 설정 여부, 합계. 설정 전이면 합계는 `null` |
| `items[].asset` · `logoUrl` · `indicator` | `btc` · `kospi`, 지표는 `mvrv_z` · `per_percentile` |
| `items[].weeklyBaseKrw` · `multiplier` · `amountKrw` | 배수는 0~3의 소수, 금액은 1,000원 단위 |
| `items[].status` · `executedKrw` · `fixed` · `fallback` | `planned` · `executed` · `skipped`. `fixed`가 `false`면 아직 바뀔 수 있다 |
| `items[].reasonCode` | `band_applied` · `gate_not_passed` · `band_pending` · `band_unavailable` |
| `items[].basis` · `trackRecord` · `failureCases` | 판단 근거, 과거 성적, 틀렸던 때 |
| `items[].renderable` · `blockedReason` | 추천 카드를 보여줄 수 있는지 |
| `kimchiPremium` | `premiumPct` · `costKrwOnPlan` · `level` · `asOf`. 없으면 `null`이고 금액은 그대로다 |
| `streak` | `weeks` · `cumulativeKrw` · `skippedLast12` · `plannedLast12` |
| `degraded` · `degradedReasons` | 일부가 빠졌는지와 이유 |

### 적립 완료 (FR-12 · FR-19)

```
POST /api/app/plan/weekly/complete
```

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `weekOf` | string | 예 | `YYYY-MM-DD` |
| `executions[].asset` | string | 예 | `btc` · `kospi`. 겹치면 안 된다 |
| `executions[].amountKrw` | integer | 아니오 | 없으면 계획 금액으로 기록 |

응답은 `{ weekOf, streakWeeks, cumulativeKrw }`다.

### 설정 (FR-13 · FR-15~17)

```
GET   /api/app/plan/settings
PATCH /api/app/plan/settings
```

- 바꿀 수 있는 값은 `monthlyBaseKrw` 하나다.

| 필드 | 설명 |
|---|---|
| `configured` · `monthlyBaseKrw` · `currentMonthlyBaseKrw` | 마지막에 넣은 값과 이번 주에 쓰는 값 |
| `pending` | 다음에 적용될 값과 주(`effectiveWeek`) |
| `startedWeek` · `allocation[]` | 시작한 주, 자산별 비율과 주간 금액 |
| `bands[]` | 구간 기준. `editable`은 항상 `false`, `reasonCode`는 `hit_rate_on_default_band` |
| `limits` | `minKrw` · `maxKrw` · `unitKrw` |

### 이번 달 합계 (FR-18)

```
GET /api/app/plan/monthly-summary?month=YYYY-MM
```

`{ month, executedKrw, plannedKrw, monthlyBaseKrw, progressPct, executedWeeks, totalWeeks, daysLeft }`

#### Error

| 코드 | 경우 |
|---|---|
| 400 `VALIDATION_ERROR` | 요청 모양이 틀림 |
| `PLAN_BASE_AMOUNT_INVALID` | 월 적립액이 범위 밖 |
| `PLAN_BAND_READ_ONLY` | 구간 기준을 바꾸려 함 |
| `PLAN_EXECUTION_INVALID` | 적립 금액이 틀림 |
| `PLAN_WEEK_NOT_CURRENT` | 이번 주가 아님 |
| `PLAN_NOT_CONFIGURED` | 설정 전 |

## API Integration

### 1. 요청 조건

- 모두 로그인해야 한다.
- 응답에 개인 금액이 있어 저장하지 않는다(`Cache-Control: no-store`).

### 2. 응답 → 화면 매핑 (FR-14)

- 화면과 BFF가 같은 타입 정의를 쓰고, 시험이 글자 단위로 비교한다.

### 3. Empty / Error

| 상황 | 결과 |
|---|---|
| 추천을 보여줄 수 없음 | 200, `renderable: false` |
| 서버 실패 | 상태 코드 그대로 |

## Changelog

- 관련 문서: `BFF-REQ-019` · `SRV-REQ-021` · `FE-REQ-024` · `RN-REQ-018` · `BFF-REQ-028`
- 구현: `rest/routes/plan.routes.ts` · `controllers/plan.controller.ts` · `plan.viewmodel.ts` `CONTRACT` = `@repo/core/plan`
  - 이전: 경로 6개(`/indicators` · `/kimchi-premium` 포함), `us_stock` · `excluded[]` · `trackRecordId` · `appliedFrom`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 남은 FR 없음. in-progress → done
- **2026-11-19**: F003 v2 순서 3 구현(`feat/f003-v2-s3-plan-screen`) — 머리 블록(v2 차이). to-do → in-progress. 루트 `F003-v2-s3-plan-screen-slice.md`
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. settings 계약 개정(D9 — 월 적립액만 · 밴드 읽기 전용), `monthly-summary` 신설(B20), 온보딩 저장 경로(B12). FR-15~19 추가
