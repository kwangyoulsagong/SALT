---
id: FE-REQ-023
feature: F003
area: fe
kind: FUNC
title: "투자 > 밸류에이션 밴드 적립 기능 정의 — 렌더 게이트 · 계산 금지 · 상태"
priority: high
labels: [기능 정의, 투자, fe, func, fsd, plan, render-gate]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F003 밸류에이션 밴드 적립 화면의 웹 동작을 정의한다. 프론트는 적립액을 계산하지 않는다 — 밴드 판정 · 배수 적용 · 반올림은 서버이고, 프론트는 게이트 판정 결과를 그대로 집행하며 사용자의 편집 · 체크를 서버로 보낸다.

화면은 투자 zone `/plan`(머리 메뉴 "적립") + 셸 홈 투자 카드 한 줄이다. 자산은 BTC · 코스피다. 슬라이스는 `entities/plan`(조회 · 표시) · `features/complete-weekly-plan` · `features/edit-plan-settings` · 위젯 `weekly-plan` · 페이지 `plan`이다. 데이터는 클라이언트 잎(React Query — 토큰은 쿠키)이고 블록 실패는 격리한다(월 합계 · 설정 실패가 금액을 막지 않는다).

## Feature Description

경로는 `packages/domain-invest/src/` 기준이다.

### 계산 금지 (FR-1 ~ FR-5)

| 항목 | 동작 |
|---|---|
| 밴드 임계값 상수 (FR-1) | 프론트 소스에 0건이다. `Z < 0`, `40.6`, `3.0` 같은 리터럴이 없다 |
| 배수 곱셈 (FR-2) | 0건이다. `base * multiplier` 를 프론트가 하지 않는다 |
| 금액 반올림 (FR-3) | 0건이다. 서버가 준 1,000원 단위 정수를 그대로 렌더한다(`entities/plan/lib/format.ts` 는 표시만) |
| 밴드 표 (FR-4) | 서버가 준 `bands` 를 렌더한다. 하드코딩 표가 0건이다 |
| 김프 `level` (FR-5) | 서버 판정을 쓴다. 프론트가 `%` 로 재판정하지 않는다 |

- 밴드 임계값이 두 곳에 있으면 갈라진다. 서버가 3.0배로 계산한 375,000원을 프론트가 2.5배 표로 설명하는 순간 신뢰가 끝나므로 서버 한 곳에서만 정한다.
- 이 금지는 lint 가 아니라 BFF 정적 시험(계산 · 임계 상수 0)과 grep 으로 지킨다(FR-6 — `done-checklist.md` §2-2 결정).

### 렌더 게이트 (FR-10 · FR-11 · FR-12 · FR-13 · FR-15)

| 상태 | 결과 |
|---|---|
| 판정 입력 (FR-10 · FR-11) | BFF 가 fail-closed 로 닫은 `renderable`(+ `blockedReason` · `trackRecordId`)만 읽는다(`entities/plan/ui/PlanAssetCard.tsx:42`) |
| `renderable` 이 `false` (FR-12) | 배수 · 근거 · 밴드 강조를 **트리 자체에서 제외**한다. CSS `display:none` 이 아니다. 관문이 꺼져 있으면 "금액에 쓰지 않았어요"로 표시한다 |
| 게이트 차단이어도 (FR-13) | `baseAmount` 는 렌더한다(금액 줄 유지) |
| `renderable` 필드가 응답에 없음 (FR-15) | `false` 로 취급한다(fail-closed) |

### 데이터 로딩 (FR-21 · FR-22 · FR-24 · FR-25)

| 항목 | 동작 |
|---|---|
| 적립 상세 (FR-21) | BFF 한 번 `GET /api/app/plan/...` 로 조립한다(`entities/plan/api/planApi.ts`) |
| upstream (FR-22) | BFF 외 upstream 직접 호출이 0건이다 |
| `kimchiPremium: null` (FR-24) | 정상 응답이다. 에러 처리하지 않는다 |
| 지표 전체 실패 (FR-25) | 지표 배열이 응답에 없어도 화면이 렌더된다 |

- 근거는 지표 값 · 백분위 · 추정 표시 · 지금 밴드 · 밴드 배수, 과거 성적은 밴드 적립 vs 정액(52주 · 90% 구간 · 해마다), 실패 이력은 예측이 뽑은 "빗나간 때"다. 실패 이력은 같은 응답에 담겨 lazy fetch 하지 않는다.

### 적립 완료 (FR-30 · FR-31 · FR-32 · FR-34 · FR-35 · FR-54)

| 항목 | 동작 |
|---|---|
| 체크 (FR-30) | `POST /api/app/plan/weekly/complete`(body 에 `weekOf`) |
| 낙관적 갱신 (FR-31 · FR-54) | **체크 상태만** 낙관적으로 갱신하고 실패 시 롤백 + 토스트. 그 외 낙관적 갱신은 0건이다(`features/complete-weekly-plan/api/useCompleteWeeklyPlan.ts`) |
| 중복 방지 (FR-32) | 서버 주 단위 멱등 + 겹쳐 누름 ref 막기(`features/complete-weekly-plan/ui/CompleteWeeklyPlanForm.tsx:38`). 더블 탭이 두 번 기록되지 않는다 |
| 체크 상태의 출처 | 사용자 수동 체크뿐이다. 원장 자동 매칭이 없다(`ADR-002` · 기본안 — 감사 문서 B20). 서버 응답 `status` 는 낙관적 값을 덮어쓴다 |
| 성공 뒤 (FR-34) | plan 키를 전부 무효화해 연속 주차 · 누적액 · 이번 달 적립 합계를 다시 받는다(`useCompleteWeeklyPlan.ts:36`) |
| 금액 고치기 (FR-35) | 자산별 실제 금액을 고칠 수 있다(기본값 = 계획액). 보내는 값은 사용자가 입력한 정수 그대로이고 프론트가 반올림 · 합산하지 않는다 |

### 설정 편집 (FR-40 ~ FR-43 · FR-45)

| 항목 | 동작 |
|---|---|
| 폼 (FR-40) | 월 적립액 1필드. 저장은 `PATCH /api/app/plan/settings` `{ monthlyBaseKrw }`. 배수 · 임계값 필드가 폼 · 요청 타입에 0개다. 밴드는 읽기 전용이다(D9 — 과거 적중률이 기본 밴드 기준) |
| 클라이언트 검증 (FR-41) | **형식만**(숫자 · 정수). 하한 · 상한 · 1,000원 단위는 서버 422 로 받는다 — 숫자를 프론트에 두면 서버와 갈린다 |
| 서버 오류 (FR-42) | `422 PLAN_BASE_AMOUNT_INVALID` 의 `field` · `min` · `max` · `unitKrw` 를 폼 필드 오류에 매핑한다(`PlanSettingsForm.tsx:30`). `422 PLAN_BAND_READ_ONLY` 는 버그 신호(폼이 보낼 수 없다)라 로그만 남긴다 |
| 저장 성공 뒤 (FR-43) | 현재 주 계획은 갱신하지 않고 "다음 계획부터" 안내한다. 첫 저장(`configured: false → true`)은 주간 계획 · 홈 블록을 revalidate 한다(B12). 저장 뒤 서버 값으로 다시 받는다 |
| 밴드 표 (FR-45) | 설정 응답 `band.rows` 를 **읽기 전용**으로 렌더한다. `editable: false` 가 아니면(계약 위반) 그래도 입력 칸을 만들지 않는다 |

### 이번 달 적립 합계 (FR-60 · FR-61 · FR-62)

| 항목 | 동작 |
|---|---|
| 조립 (FR-60) | `GET /api/app/plan/monthly-summary` 한 번. 별도 쿼리 · 블록 격리로 목표 카드와 경계를 나눈다. 합계 칸은 `/plan` 안에 있다 |
| 계산 (FR-61) | 합계 · 진행률 · 남은 일수 계산 코드가 0건이다(공통 기준 ③) |
| 실패 (FR-62) | `status: 'unavailable'` 이면 이 블록만 오류이고 나머지는 렌더한다(`widgets/weekly-plan/ui/WeeklyPlanBoard.tsx:98-101`) |

### 금지 동작 (FR-50 ~ FR-53)

| 항목 | 동작 |
|---|---|
| 주문 실행 (FR-50) | 경로가 0건이다. 거래소 주문 · 출금 API 를 부르는 코드가 없다 |
| 김프 차익거래 (FR-51) | 안내 로직이 0건이다 |
| 매도 문구 (FR-52) | `Z >= 7` 에서 매도 문구를 만드는 분기가 0건이다. 0x 는 "신규 적립 없음"으로만 매핑된다 |
| 점수 · 등급 (FR-53) | 미실행 주차에 대한 점수 · 등급 · 벌점 계산이 0건이다 |

### 상태 (주간 계획)

| 상태 | 결과 |
|---|---|
| `loading` | `ready` 로 간다 |
| `ready` + `renderable=false` | `gated` — 기본액만 + 사유 |
| `ready` + 지표 없음 | `degraded` — 기본액만 + "밴드 조정 없음" |
| `ready` + `multiplier=0` | `zeroWeek` — "신규 적립 없음"(매도 아님) |
| `ready` + 체크 | `completing` → `completed`. 실패하면 `ready` + 토스트 |
| BFF 5xx | `error`(재시도 버튼) |

### 하지 않는 것

- 온보딩 3단계 · 목표 화면 상단 합계 · 설정 화면(F006) 그룹은 만들지 않는다.
- `entities/indicator` · `fx` 는 만들지 않는다(서버가 한 응답으로 준다).
- 관측성 이벤트 `plan_multiplier_blocked`(FR-16)는 보낼 곳이 없어 이 REQ 에서 하지 않는다(`OPS-001` FR-9).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경: 선행 `FE-REQ-022`(UI) · `BFF-REQ-020`(계약), 짝 `FE-REQ-024`(API) · `025`(PERF), 규칙 `fsd-entities.md` · `fsd-features.md` · `streaming-ssr.md`. 슬라이스 구성(옛): `entities/plan/{model,ui,api}` · `entities/indicator` · `entities/fx` · `features/complete-weekly-plan` · `features/edit-plan-settings`(설정 화면 · 온보딩 공용 — 2026-09-21 D9 · B12) · `entities/plan/ui/MonthlyAccumulationSummary`(목표 화면 상단 — 2026-09-21 B20) · `widgets/home-briefing` · `pages/assets`
  - 대체·은퇴된 FR(2026-11-19 정리, `WEB-perf-req-close-slice.md`): FR-6 lint 는 못 막는다는 결정(`done-checklist.md` §2-2, 2026-11-04)으로 대체 · FR-10 셀렉터 `selectMultiplierRenderable(plan, assetId)` 는 BFF 가 닫은 `renderable` 으로 대체 · FR-14 홈에 밴드 카드가 없어 대체 · FR-16 `plan_multiplier_blocked` 이벤트는 `OPS-001` FR-9 로 범위 이동(배포 안 함 — 보낼 곳이 없다) · FR-20 홈 ② RSC + Suspense 는 클라이언트 잎으로 대체 · FR-23 실패 이력 lazy fetch 는 한 응답으로 대체 · FR-30 경로 `POST /bff/plan/weekly/{planId}/complete` 는 v2 모양으로 · FR-32 `Idempotency-Key`(`planId + weekOf`)는 서버 주 단위 멱등으로 · FR-33 원장 sync 자동 매칭은 2026-09-21 개정으로 · FR-44 온보딩 3단계 공용 폼은 온보딩 은퇴로 대체
  - 미충족: FR-16 게이트 차단 이벤트(`OPS-001` FR-9 착수 시) · zod 런타임 파싱(FR-2 — BFF 가 fail-closed 로 모양을 지킨다, 앱 착수 때 다시 본다)
  - 확인(2026-11-19 FR 대조, 판정 done): FR-1~5 충족(grep 0) · FR-10 · 11 · 15 · FR-12 · 13 충족(`PlanAssetCard.tsx:42`) · FR-21 · 22 충족 · FR-24 · 25 충족 · 대체 · FR-31 · 54 충족 · FR-34 · 35 충족 · FR-40~43 · 45 충족 · FR-61 · 62 충족 · FR-50~53 충족
  - 테스트 계획(옛): 단위 `renderable` 누락 → `false` · 김프 `level` 재계산 없음 · 컴포넌트 `renderable:false` → 배수 노드 부재 · `multiplier:0` → "매도" 문자열 부재 · `kimchiPremium:null` → 적립 총액 존재 · 통합 더블 탭 → complete 요청 1회 · 정적 임계값 리터럴 0 · 주문/출금 API 문자열 0
  - 열린 질문(옛): `bandConfig` 를 서버에서 받으면 밴드 표 즉시 렌더가 불가능해 정적 셸에 밴드 축만 그리고 현재 위치만 스트리밍하는 절충 필요 · `BFF-REQ-020` 기준 경로 드리프트 · `trackRecordId` 가 있는데 fetch 실패 시 렌더된 배수를 되돌릴지
  - 옛 표기(대체 전): 적립 상세 `GET /bff/plan/weekly` · 밴드 표 `bandConfig[]` · 지표 실패 `indicators: []` · 셀렉터 `selectMultiplierRenderable` · 컴포넌트 시험 `queryBy...` · `multiplier: 0` · 주간 환산 `× 12 ÷ 52` · `÷ 4`(프론트 계산 0건, 서버가 하고 화면의 "주간 N원" 은 저장 응답 `assets[].weeklyBaseKrw` 합 — FR-44) · 자산에서 폐기된 `excluded`(Puell · CAPE) · v1 시드(4/4 · 2025-10)는 쓰지 않는다
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — FR-16 은 `OPS-001` FR-9 로 범위 이동 · FR-6 lint 는 2026-11-04 결정으로 대체. in-progress → done
- **2026-11-19**: F003 v2 순서 3 구현(`feat/f003-v2-s3-plan-screen`) — 머리 블록(v2 차이). to-do → in-progress. 루트 `F003-v2-s3-plan-screen-slice.md`
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. FR-33(수동 체크만 — ADR-002 · B20), FR-40~44(월 적립액 1필드 · `PATCH /api/app/plan/settings` · 온보딩 공용 — D9 · B12) 개정. FR-35·45, G절 FR-60~62(이번 달 적립 합계) 추가
