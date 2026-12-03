---
id: SRV-REQ-021
feature: F003
area: srv
kind: API
title: "플랜 > 밸류에이션 밴드 적립 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 플랜, api, rest, contract, plan, indicator]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F003 밸류에이션 밴드 적립(`plan` 컨텍스트)의 REST 계약을 정의한다. 경로 다섯, 모두 `authMiddleware`다. 응답 모양은 `salt-server/src/plan/application/api/views.ts` + Swagger(`presentation/plan.routes.ts`)가 기준이다.

김프 · 연속 · 지표 · 성적 · 실패 사례는 `GET /api/plan/weekly` 한 응답에 있다(화면 하나가 한 번 읽는다). 그래서 `kimchi-premium` · `streak` · `indicators` · `track-record` 경로는 두지 않는다. 자산은 `btc` · `kospi`, 금액은 원 정수, 비율은 소수다. BFF 짝은 `BFF-REQ-019`~(소비 `BFF-REQ-021`)다.

## API Specs

### 주간 계획

- 이번 주(또는 `weekOf`) 자산별 적립 금액 · 근거 코드 · 게이트 · 김프 · 연속을 한 번에 준다.

```
GET /api/plan/weekly
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `weekOf` | string | X | 그 주 KST 월요일 날짜(예: `2026-09-07`) |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `weekOf` | KST 월요일 |
| `totalKrw` | 합계. 1,000원 단위 |
| `items[].symbol` · `weeklyBaseKrw` · `amountKrw` | 자산 · 주간 기본액 · 이번 주 금액 |
| `items[].multiplier` | 소수, 0 ~ 3 |
| `items[].band` | `{ code, rangeCode }` — 코드. 문구는 프론트 |
| `items[].indicator` | `{ name, value, percentile, asOf, fallback }` |
| `items[].renderable` · `blockedReason` | 3종 게이트. `renderable: false`여도 200이다 |
| `items[].reasonCode` · `reasonParams` | 근거 코드 · 수치 |
| `kimchiPremium` | `{ premiumPct, costKrwOnPlan, level: 'low' \| 'normal' \| 'high', noteCode, asOf }`. 실패하면 `null`이고 `items` 금액은 유효하다 |
| `streak` | `{ weeks, cumulativeKrw, skippedLast12 }` |

#### Error

| 코드 | 경우 |
|---|---|
| 200 `configured: false` | 설정 전(404 `PLAN_NOT_READY`가 아니다) |

### 주간 적립 체크

- 수동 체크만 있다. 원장 자동 매칭은 없다(`ADR-002` · B20).

```
POST /api/plan/weekly/complete
```

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `weekOf` | string | O | 이번 주만 가능 |
| `executions[].symbol` | string | O | 심볼 |
| `executions[].amountKrw` | number | X | 생략하면 `plannedKrw` |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `streakWeeks` | 연속 주차 |
| `cumulativeKrw` | 누적액 |

#### Error

| 코드 | 경우 |
|---|---|
| 422 `PLAN_EXECUTION_INVALID` | 음수이거나 상한 초과 — `{ asset, min, max }` |
| 422 `PLAN_WEEK_NOT_CURRENT` | 이번 주가 아니다 |
| 422 `PLAN_NOT_CONFIGURED` | 설정 전 |

### 설정 조회 · 저장

- `PATCH`가 온보딩 3단계(B12)의 저장 API다. 온보딩 전용 엔드포인트는 없다.

```
GET /api/plan/settings
PATCH /api/plan/settings
```

#### Request Body — PATCH

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `monthlyBaseKrw` | number | O | 정수 · 1,000원 단위 · `limits` 범위 안. 이 키 하나뿐이다(`.strict()` — 모르는 키는 400) |

#### Response — 200 (`PlanSettingsResult`)

```ts
type PlanSettingsResult = {
  configured: boolean;                 // false = PlanSettings 0건 (온보딩 전). 404가 아니다
  monthlyBaseKrw: number | null;       // 사용자가 넣은 원값
  assets: Array<{
    symbol: string;
    monthlyBaseKrw: number;            // 이 자산 몫
    weeklyBaseKrw: number;             // 서버 환산 (×12÷52, 1,000원 반올림)
    enabled: boolean;
    band: {
      presetKey: string;
      version: number;
      editable: false;                 // 항상 false
      readOnlyReason: 'hit_rate_on_default_band';
      rows: Array<{ code: string; lower: number | null; upper: number | null; multiplier: number }>;
    };
  }>;
  limits: { minMonthlyKrw: number; maxMonthlyKrw: number; unitKrw: 1000 };
  conversion: { ruleCode: 'monthly_x12_div52'; roundingKrw: 1000 };
};
```

#### Error

| 코드 | 경우 |
|---|---|
| 422 `PLAN_BASE_AMOUNT_INVALID` | 정수 · 1,000원 단위 · 범위 위반 — `{ field, min, max, unitKrw }` |
| 422 `PLAN_BAND_READ_ONLY` | 본문에 `bandConfig` · `thresholds` · `multipliers` · `bands` · `allocation` 키(D9) — `{ field }` |
| 400 | 알 수 없는 키 |

### 이번 달 합계

```
GET /api/plan/monthly-summary
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `month` | string | X | `YYYY-MM`. 생략하면 이번 달(KST) |

#### Response — 200 (`MonthlySummaryResult`)

```ts
type MonthlySummaryResult = {
  month: string;                       // "2026-09" (KST)
  executedKrw: number;                 // weekOf 가 이 달인 executed 행 합
  plannedKrw: number;                  // 같은 행들의 계획액 합 (배수 반영)
  monthlyBaseKrw: number | null;       // 설정값 (비교용)
  progressPct: number | null;          // plannedKrw 0 이면 null
  executedWeeks: number;
  totalWeeks: number;
  daysLeft: number;                    // KST 말일까지
  asOf: string;
};
```

#### Error

| 코드 | 경우 |
|---|---|
| 200 | 계획이 0건이어도 200(`executedKrw: 0` · `progressPct: null`) |
| 400 `PLAN_MONTH_IN_FUTURE` | `month` 형식이 틀리거나 오지 않은 달 — `currentMonth` 포함 |

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 인증 | 다섯 경로 모두 `authMiddleware` |
| 멱등 | `POST /weekly/complete`는 같은 주차 · 심볼을 다시 불러도 중복이 없다(한 행 갱신). `PATCH /settings`는 같은 값 재저장이 계획 · 행을 늘리지 않는다(쓰기 0) |
| 수동 체크 | 부분 실행(일부 심볼만)을 허용한다. 수동 체크는 심볼별이다 |

### 2. 응답 → 화면 매핑

| 규칙 | 내용 |
|---|---|
| 코드와 문구 (FR-4) | `band.code` · `reasonCode` · `blockedReason` · 김프 `level` · `noteCode`는 코드다. 문구는 프론트가 고른다 |
| 게이트 (FR-1 · FR-2 · FR-3) | `renderable` · `blockedReason`이 `items`에 늘 담긴다. `renderable: false`도 200이다 |
| 금액 (FR-9 · FR-10) | 1,000원 단위(원 단위가 아니다). `multiplier`는 소수 0 ~ 3이다. DB CHECK는 `20261119300100_plan_weekly/migration.sql:47-48` |
| 김프 (FR-7) | `kimchiPremium: null`이어도 `items` 금액은 유효하다(시험 `domain/__tests__/plan.test.ts:260`) |
| 매도 지시 (FR-14) | 서버가 만들지 않는다. 0배는 `amountKrw: 0`일 뿐이다 |
| 밴드 읽기 전용 (FR-24) | `band.editable`은 항상 `false`, `readOnlyReason`은 코드다. 문구("과거 적중률이 기본 밴드 기준이라 바꿀 수 없습니다")는 프론트가 만든다 |
| 합계 (FR-27) | 금액 · 진행률 · 남은 일수는 서버 계산값이다. 프론트는 표시만 한다 |

### 3. 조회 동작

| 항목 | 내용 |
|---|---|
| 저장 반영 (FR-11 · FR-20) | `PATCH /settings` 뒤 다음 주 계획부터 반영한다. 이미 만든 계획은 소급하지 않는다. 첫 저장(`PlanSettings` 0건)은 생성 + 그 주 계획 upsert다(`application/UpdatePlanSettings.ts:32-46`) |
| 설정 없음 (FR-23) | `GET /settings` · `GET /weekly` 둘 다 200 `configured: false`다. 설정 화면이 온보딩 없이도 열린다 |
| 체크 금액 (FR-26) | `amountKrw`를 생략하면 `plannedKrw`. 음수 · 상한 초과는 422 `PLAN_EXECUTION_INVALID`(`domain/policy/execution.ts:10`) |
| 계획 0건 (FR-28) | `GET /monthly-summary`는 200이다 |
| 형식 (FR-29) | `month` 형식은 DTO(`presentation/dto/plan.dto.ts`)가, 오지 않은 달은 `application/GetMonthlySummary.ts`가 KST 오늘 달과 비교해 `PlanMonthInFutureError`로 막는다 |
| 입력 검증 (FR-21 · FR-22) | DTO `presentation/dto/plan.dto.ts:6`(`.strict()`) · 밴드 키 422가 먼저(`presentation/plan.controller.ts:40`) |

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 설정 전 | 200 `configured: false` |
| 게이트 닫힘 | 200 + `renderable: false` |
| 김프 실패 | `kimchiPremium: null`, 금액 유지 |
| 422 | `PLAN_BASE_AMOUNT_INVALID` · `PLAN_BAND_READ_ONLY` · `PLAN_EXECUTION_INVALID` · `PLAN_WEEK_NOT_CURRENT` · `PLAN_NOT_CONFIGURED` |
| 400 | 알 수 없는 키 · `PLAN_MONTH_IN_FUTURE` |

### 5. 문서

| 항목 | 내용 |
|---|---|
| Swagger (FR-15) | `presentation/plan.routes.ts:146~293` · `swagger.test.ts`(failOnErrors). 응답 예시에 실제 금액을 넣지 않는다 |

### 6. 검증

| 항목 | 내용 |
|---|---|
| 경로 다섯 p95 | weekly 2.9 · settings 0.7 / PATCH 7.1 · complete 5.0 · monthly 1.0ms(루트 슬라이스 `F003-v2-s2-plan-server-slice.md`) |
| 시험 | `domain/__tests__/plan.test.ts` · `planUseCases.test.ts`(이번 · 지난 달 200 · 다음 달 · 내년 400 · KST 월 경계 11-30T15:00Z = 12월 · 변이 · Swagger 400 사유) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 본문은 머리 블록(2026-11-19 순서 2 실제 계약)과 "정리 2026-11-19 — FR 대조" 결과를 기준으로 정리했다. 남은 FR 없음, 판정 done. BFF 짝 · 화면은 순서 3에서 닫혔다.
  - 폐기된 경로(본문에서 뺌): `GET /api/plan/kimchi-premium`(`{ premiumPct, upbitPrice, binancePriceKrw, fxRate, asOf, level, degraded }`) · `GET /api/plan/streak`(`?weeks=12`) · `GET /api/indicators`(`?names=mvrv_z,cape`, `IndicatorState`) · `GET /api/indicators/:indicator/track-record`(`TrackRecord`, 없으면 404 — FR-13). `IndicatorState` · `TrackRecord`(`signalTypes` · `hits` · `misses`) 타입도 함께 폐기. F004가 이 경로로 게이트를 판정한다는 전제는 2026-10-29 전수 조사에서 사실이 아님이 확인됐다 — F004는 판단 · 추천 스냅샷 원장에서 실패사례를 읽는다(`SRV-REQ-024` FR-105 · 134 · 176, `GetCoachDetail.ts`).
  - 옛 `WeeklyPlanResult` 필드(폐기): `assetType`(`crypto` · `us_stock`) · `indicator.staleDays` · `secondaryIndicators`(Puell, 표시만 — FR-5) · `trackRecordId`(필수, null이면 `renderable: false` — FR-1 · 2, `blockedReason: 'track_record_missing'`) · `narrative`(LLM 문장) · `excluded[]`(`kr_stock` — FR-8) · `degraded` · `degradedReasons`(`indicator_stale` · `indicator_unavailable` · `kimchi_unavailable`). `indicator.staleDays`가 `지표 3일 지연` 배지의 근거였다(FR-6). 이 중 FR-5 · 6 · 8은 v2에서 `fallback` · `band_pending`으로 대체됐고, FR-1 · 2는 `trackRecordId` 대신 `renderable` + `blockedReason`으로 대체됐다.
  - 옛 설정 응답: `assetType`(`crypto` · `us_stock`), `presetKey` 값 `"mvrv_z"` · `"cape_percentile"`.
  - 개정 이력: FR-20~29 추가(2026-09-21, B12 · B20), 엔드포인트 9개 등록 기준이었다(settings GET · PATCH 분리 + `monthly-summary`). 코드: `src/plan/application/api/views.ts` · FR-29 고침 2026-11-19.
  - 열린 질문(당시): F004가 `track-record`를 직접 부를지 `coach`가 `indicator/application/api`를 ACL로 부를지(후자가 DDD 규칙에 맞다), 수동 체크 취소 API(`DELETE /weekly/complete?weekOf&symbol`, `DB-REQ-014` Open Question), `monthly-summary`를 `GET /weekly`에 넣을지(별도로 둔 이유: 목표 화면은 주간 계획 전체가 필요 없다), `reasonParams` discriminated union.
  - 선행: `SRV-REQ-020` · `DB-REQ-013`~`016`. 소비: `SRV-REQ-024`.
  - 옛 표기와 요청 · 응답 요약(기록용): 경로 `/api/plan/weekly` · `/api/plan/weekly/complete` · `/api/plan/settings` · `/api/plan/monthly-summary` · `/api/plan/kimchi-premium` · `/api/plan/streak` · `/api/indicators` · `/api/indicators/:indicator/track-record`. 요청 `?weekOf?` · `{ weekOf, executions: [{ symbol, amountKrw? }] }` · `{ monthlyBaseKrw }` · `?month=YYYY-MM`. 응답 `{ streakWeeks, cumulativeKrw }` · `{ streakWeeks, cumulativeKrw, skippedLast12 }` · `{ items: IndicatorState[] }` · `TrackRecord | 404`. 호출 표기 `GET /api/plan/monthly-summary` · `GET · PATCH /api/plan/settings` · `PATCH /api/plan/settings` · `POST /api/plan/weekly/complete` · `POST /complete` · `GET /indicators/:indicator/track-record`. 요약 · 연결 규칙: `weekly` · `/weekly` 한 응답, `excluded` · `indicator` · `indicator.fallback` · `staleDays` · `trackRecordId: null`, `executed` 행만 합산, `executions` 배열, `{ monthlyBaseKrw: number }`, `IndicatorTrackRecord`(옛 게이트 소스), `editable: false`, `Z ≥ 7`에서도 `amountKrw: 0`(FR-14), 코드 `application/api/views.ts` · `plan.routes.ts` · `domain/policy/monthlySummary.ts:23`, 브랜치 `feat/f003-v2-s2-plan-server`. FR-12 · FR-25(멱등)는 위 요청 조건 표에 있다.
- **2026-11-26**: S4a 파일만 걸침 — plan 유스케이스가 옮겨 간 자리. 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-19**: FR-29 고침 — 오지 않은 달 400 `PLAN_MONTH_IN_FUTURE`(KST 경계 · 변이 시험). 남은 FR 없음 → done
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — BFF 짝 · 화면은 순서 3 에서 닫힘. FR-29(미래 달 400) 하나가 남아 in-progress 유지
- **2026-11-19**: F003 v2 순서 2 — 경로 다섯 구현 · 머리 블록(실제 계약). to-do → in-progress. 루트 `F003-v2-s2-plan-server-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. settings 계약 개정(D9 — 월 적립액만 편집, 밴드 읽기 전용) · 온보딩 저장 = `PATCH /settings`(B12) · `GET /monthly-summary` 신설(B20) · `complete` 수동 체크만(ADR-002). FR-20~29 추가, FR-11 개정
