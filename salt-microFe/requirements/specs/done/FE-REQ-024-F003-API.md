---
id: FE-REQ-024
feature: F003
area: fe
kind: API
title: "투자 > 밸류에이션 밴드 적립 API 연동 정의"
priority: high
labels: [API 연동, 투자, fe, api, bff, plan]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F003 밸류에이션 밴드 적립(`/plan`) 웹이 부르는 BFF 엔드포인트와 응답 계약(`BFF-REQ-020` 준수)을 정의한다. 프론트는 BFF 만 부르고 `salt-server` · 지표 제공자 · Upbit/Binance 를 직접 부르지 않는다.

화면은 클라이언트 잎(React Query)에서 호출하고, 계약 타입은 `packages/core/src/plan/plan.ts` CONTRACT 블록에 두어 BFF 와 글자 대조한다. 경로는 BFF 계약의 `/api/app/plan/*` 모양이다.

## API Specs

### 주간 계획 조회

- 이번 주 적립 계획 · 자산별 근거 · 밴드 · 김프 · 성적 · 실패 사례를 한 응답으로 준다(`GET /bff/plan/weekly` 에서 BFF 계약 `/api/app/plan/*` 모양으로 정리).

```
GET /api/app/plan/weekly
```

#### Response — 200

```ts
type WeeklyPlanViewModel = {
  planId: string;
  weekOf: string;              // YYYY-MM-DD (월요일, KST)
  totalAmount: number;         // 원, 1000 단위 정수
  currency: 'KRW';
  status: 'pending' | 'completed';
  completedAt: string | null;

  items: PlanItemViewModel[];
  kimchiPremium: KimchiPremiumViewModel | null;
  streak: { weeks: number; cumulativeAmount: number; missedWeeks: number };
  excluded: { assetClass: string; reason: string }[];
};

type PlanItemViewModel = {
  assetId: string;
  symbol: string;              // 'BTC' | 'VOO' ...
  baseAmount: number;          // 원, 1000 단위
  amount: number;              // 원, 1000 단위 (서버 계산 결과)

  // 렌더 게이트 - 이 3개가 판정의 전부다
  renderable: boolean;
  blockedReason: 'NO_TRACK_RECORD' | 'INDICATOR_STALE' | 'INDICATOR_UNAVAILABLE' | null;
  trackRecordId: string | null;

  // renderable === true 일 때만 의미가 있다
  multiplier: number | null;   // 0 | 0.25 | 0.5 | 1 | 2 | 3
  band: { code: string; label: string } | null;
  reasonCode: string | null;
  reasonParams: Record<string, string | number> | null;
  narrative: string | null;    // LLM 보강 문장. 없을 수 있다
  bandConfig: BandRow[] | null;
  indicator: { code: string; value: number; asOf: string; staleDays: number } | null;
  secondaryIndicators: { code: string; value: number; label: string }[];
};

type BandRow = { code: string; label: string; multiplier: number; current: boolean };

type KimchiPremiumViewModel = {
  percent: number;             // +1.2
  level: 'low' | 'normal' | 'high';
  costAmount: number;          // 원. 이번 주 적립액 중 프리미엄 비용
  asOf: string;
};
```

#### Error

| 코드 | 경우 |
|---|---|
| `401` `UNAUTHORIZED` | 로그인 리다이렉트 |
| `404` `PLAN_NOT_READY` | 온보딩 유도("월 얼마씩?") |
| `502` / `504` `UPSTREAM_*` | "잠시 후 다시" + 재시도 |

### 적립 완료

- 이번 주 적립을 체크한다. 경로는 BFF 계약 `POST /api/app/plan/weekly/complete`(body 에 `weekOf`)이다.

```
POST /api/app/plan/weekly/complete
```

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `weekOf` | string | O | 주 시작일(월요일, KST) |

#### Error

| 코드 | 경우 |
|---|---|
| `409` `ALREADY_COMPLETED` | 체크 상태로 동기화. 토스트 없음 |
| `401` `UNAUTHORIZED` | 로그인 리다이렉트 |

- 요청 · 응답에 원장 매칭 필드(`matched*`)가 0건이다(`ADR-002`).

### 설정 조회

- 월 적립액 설정과 읽기 전용 밴드를 준다.

```
GET /api/app/plan/settings
```

#### Response — 200

```ts
// BFF-REQ-020 PlanSettingsViewModel 과 같은 타입
type PlanSettingsViewModel = {
  configured: boolean;
  monthlyBaseKrw: number | null;
  assets: {
    symbol: string; monthlyBaseKrw: number; weeklyBaseKrw: number; enabled: boolean;
    band: { presetKey: string; version: number; editable: false; readOnlyReason: 'hit_rate_on_default_band';
            rows: { code: string; lower: number | null; upper: number | null; multiplier: number }[] };
  }[];
  limits: { minMonthlyKrw: number; maxMonthlyKrw: number; unitKrw: number };
};
```

| 필드 | 설명 |
|---|---|
| `configured` | `false` 는 200 정상 값이다. 설정 유도 근거로 쓴다(FR-13) |

### 설정 저장

- 월 적립액 한 필드만 저장한다. 밴드 · 배수 · 임계값 키는 요청 타입에 없다(D9 · B12).

```
PATCH /api/app/plan/settings
```

#### Request Body

```ts
type PlanSettingsPatch = { monthlyBaseKrw: number };
```

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `monthlyBaseKrw` | number | O | 월 적립액(원) |

#### Error

| 코드 | 경우 |
|---|---|
| `422` `PLAN_BASE_AMOUNT_INVALID` | 필드 아래에 서버 `min` · `max` · `unitKrw` 로 오류 |
| `422` `PLAN_BAND_READ_ONLY` | 화면 오류 없음 · 로그만(폼이 보낼 수 없는 값이다) |

### 이번 달 적립 합계

- 이번 달 실행액 · 계획액 · 진행률을 서버 값으로 준다(B20).

```
GET /api/app/plan/monthly-summary?month=
```

#### Response — 200

```ts
type MonthlySummaryViewModel = {
  status: 'ok' | 'unavailable';
  month: string;
  executedKrw: number | null; plannedKrw: number | null; monthlyBaseKrw: number | null;
  progressPct: number | null; executedWeeks: number | null; totalWeeks: number | null; daysLeft: number | null;
};
```

| 필드 | 설명 |
|---|---|
| 숫자 전부 | 서버 값이다. `progressPct: null` 은 정상 값(계획 0)이다(FR-14) |

## API Integration

### 1. 요청 조건

| 위치 | 내용 |
|---|---|
| 호출 주체 | 클라이언트 잎 — RSC fetch 가 없다. BFF 응답이 `no-store`(`bff/src/rest/controllers/plan.controller.ts:41~75`) (FR-10) |
| 인증 | HttpOnly 쿠키. 토큰을 JS 에서 읽지 않는다 — `packages/web-shared/src/api/apiFetch.ts:50`(`credentials: same-origin`) (FR-9) |
| 계약 타입 | `packages/core/src/plan/plan.ts:10` — `packages/core` 에 두고 web 이 공유한다. BFF 와 글자 대조 (FR-1) |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| `renderable` 없음 | `false` 로 파싱한다(fail-closed). BFF 가 `renderable` 없으면 `false`(`bff/src/services/plan.viewmodel.ts:5`) (FR-3) |
| `multiplier: 0` | 정상 값이다. falsy 처리로 `null` 과 섞지 않는다 (FR-4) |
| `kimchiPremium: null` | 정상 값이다 (FR-5) |
| `narrative: null` | 정상 값이다. LLM 0 — `narrative` 없음 (FR-6) |
| 금액 필드 | 서버가 반올림한 정수다. 프론트가 다시 반올림하지 않는다 (FR-7) |
| `PlanSettingsPatch` | 밴드 · 배수 · 임계값 키가 타입 수준에서 없다. `band.editable` 은 리터럴 `false` 로 파싱한다 (FR-12) |
| `configured: false` | 200 정상 값 — 설정 유도 근거 (FR-13) |
| `MonthlySummaryViewModel` | 숫자 전부 서버 값. `progressPct: null` 은 정상 값 (FR-14) |

### 3. Empty / Error

| 상태 | 화면 |
|---|---|
| `401` | 로그인 리다이렉트 |
| `404` `PLAN_NOT_READY` | 온보딩 유도 |
| `409` complete | 체크 상태로 조용히 동기화 |
| `422` 두 코드 | 위 표대로 매핑 |
| `502` / `504` | "잠시 후 다시" + 재시도 |

### 4. 금지

| 항목 | 내용 |
|---|---|
| `salt-server` 직접 호출 (FR-20) | 0건 |
| 지표 제공자 · Upbit · Binance 직접 호출 (FR-21) | 0건 |
| 거래소 API 키 (FR-22) | 요청 · 응답에 실리는 경로 0건 |
| 주문 · 출금 엔드포인트 문자열 (FR-23) | 0건 |
| 응답 원본 로깅 (FR-24) | 콘솔에 통째로 로깅하는 코드 0건 |
| 원장 매칭 필드 (FR-15) | complete 요청 · 응답에 `matched*` 0건(`ADR-002`) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. Acceptance Criteria · FR 대조 · 열린 질문을 Changelog 로 옮겼다
  - 배경: 선행 `BFF-REQ-020`(계약) · `BFF-REQ-021`(upstream), 짝 `FE-REQ-022`(UI) · `023`(FUNC) · `025`(PERF). 화면 자리는 투자 zone `/plan`, 온보딩 3단계 · 목표 화면 상단 합계 · 설정 화면(F006)은 만들지 않는다(루트 `F003-v2-s3-plan-screen-slice.md`)
  - 대체·범위 이동된 FR(2026-11-19 정리, `WEB-perf-req-close-slice.md`): FR-2 zod 런타임 파싱은 `RN-REQ-018` FR-1 로 범위 이동(웹은 BFF fail-closed 가 모양을 지킨다 — 남은 것, RN 착수 시) · FR-6 `narrative` LLM 0 · FR-8 `Idempotency-Key: {planId}:{weekOf}` 헤더는 서버 주 단위 멱등 + ref 막기로 대체 · FR-10 RSC fetch `cache: 'no-store'` 는 RSC fetch 가 없어 BFF `no-store` 로 · FR-11 실패 이력 404 정상 경로(실패 이력 경로가 없다 — `GET /bff/indicator/{code}/track-record` 삭제)
  - 옛 경로(대체 전): 주간 계획 `GET /bff/plan/weekly`(RSC) · 적립 완료 `POST /bff/plan/weekly/{planId}/complete`(Server Action) · 설정 조회 `GET /bff/plan/settings` · 설정 저장 `PATCH /bff/plan/settings`(개정 2026-09-21 PUT→PATCH, 밴드 필드 제거) · 이번 달 합계 `GET /bff/plan/monthly-summary?month=`(RSC, 목표 화면 상단 — 신규 2026-09-21 B20)
  - 확인(2026-11-19, 판정 done): FR-1 `packages/core/src/plan/plan.ts:10` · FR-3 BFF `plan.viewmodel.ts:5` · FR-4 · 5 · 7 충족 · FR-9 쿠키 · FR-12~15 충족(패치 타입 밴드 키 0 · `editable: false` 리터럴 · `configured: false` 정상 · `progressPct: null` 정상 · `matched*` 0) · FR-20~24 충족(grep)
  - 열린 질문(옛): `bandConfig` 항목마다 반복 시 응답 크기(루트에 한 번만 담을지) · 경로(`/bff/plan/*`)·필드명(`totalAmount` · `planId`)이 `BFF-REQ-020`(`/api/app/plan/*` · `totalKrw`)과 다른 드리프트 · complete `Idempotency-Key` 를 프론트가 만들면 재설치 후 키가 달라질 수 있어 서버가 `planId+weekOf` 로 자체 중복 판정도 필요
  - 2026-10-29 전수 조사 정정: FR-50 은 이 REQ 가 아니라 `FE-REQ-012` FR-50(뷰모델 타입 공유) — Changelog 의 "FR-50 범위 밖"은 그 뜻. 시세 · 관심 · 인증 뷰모델 한 벌화를 이 REQ 로 가리키던 코드 주석 3 · 문서 7곳을 `FE-REQ-012` FR-50 으로 바로잡았다
  - 옛 표기 보충(대체 전): 경로 `/bff/plan/weekly` · `/bff/plan/weekly/{planId}/complete` · `/bff/plan/settings`(`PATCH` body `{ monthlyBaseKrw }` 하나, 설정 조회는 `GET /settings`) · `/bff/plan/monthly-summary?month=` · `/bff/indicator/{code}/track-record`(`track-record` 404 정상 경로) · zod 파싱 실패는 `degraded` 폴백
  - 2026-11-19 F003 v2 순서 3 머리 블록 요지: 자산 BTC · 코스피(Puell · CAPE · `excluded` 폐기), 근거는 지표 값 · 백분위 · 추정 표시 · 지금 밴드 · 밴드 배수(관문이 꺼져 있으면 "금액에 쓰지 않았어요"), 과거 성적은 밴드 적립 vs 정액(52주 · 90% 구간 · 해마다), 실패 이력은 예측이 뽑은 "빗나간 때"(v1 시드 4/4 · 2025-10 은 쓰지 않는다). 슬라이스 `entities/plan` · `features/complete-weekly-plan` · `features/edit-plan-settings` · 위젯 `weekly-plan` · 페이지 `plan` — `entities/indicator` · `fx` 는 만들지 않는다. 데이터는 클라이언트 잎 · 블록 실패 격리. 완료 체크는 체크 상태만 낙관적 · 금액 고치기(FR-35) · 서버 주 단위 멱등 + 겹쳐 누름 ref 막기(FR-32) · 실패 이력 lazy fetch 없음(FR-23) · 미충족 FR-16 게이트 차단 이벤트(배포 환경 확정 시)
  - 옛 FR 번호 매핑: 2026-09-21 추가 FR-12 · 13 · 14 · 15(D9 · B12 · B20 · ADR-002) · 에러 매핑 `PLAN_BASE_AMOUNT_INVALID`(개정) · `PLAN_BAND_READ_ONLY`(신규 D9)
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — FR-2 는 `RN-REQ-018` FR-1 로 범위 이동 · FR-10 은 BFF `no-store` 로. in-progress → done
- **2026-11-19**: F003 v2 순서 3 구현(`feat/f003-v2-s3-plan-screen`) — 머리 블록(v2 차이). to-do → in-progress. 루트 `F003-v2-s3-plan-screen-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-28**: `F000-api-error-normalize`(파일만 걸침) — `ChartPeriod` enum 추가(파일 머리 REQ). FR-50 타입 공유 범위 밖 그대로. 동작 무변경(4xx 재시도 0 유지)
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. 설정 저장 PUT→PATCH · 월 적립액 1필드(D9 · B12), `monthly-summary` 신설(B20), 422 코드 개정. FR-12~15 추가
