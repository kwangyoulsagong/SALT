---
id: SRV-REQ-020
feature: F003
area: srv
kind: FUNC
title: "플랜 > 밸류에이션 밴드 적립 기능 정의 (금액 · 게이트 · 폴백 · 실행 기록)"
priority: high
labels: [스키마 정의, 플랜, ddd, domain, band-engine, indicator, kimchi-premium]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F003 밸류에이션 밴드 적립에서 서버가 하는 일을 정의한다. 서버는 금액과 사람 기록만 맡는다. 주간 적립 금액, 3종 게이트, 폴백, 주 경계, 실행 기록, 기본액 설정, 이번 달 합계가 그 범위다.

컨텍스트는 `plan` 하나다(portfolio 서비스, `ADR-006` §1, S4 전이라 Express). 지표 · 밴드 · 52주 검산 관문 · 실패 사례 · 김프는 예측 뷰(`FC-REQ-029`)가 만들고, 서버는 읽어서 금액만 정한다. 이 문서는 구현 FR(5 · 8 · 10~12 · 20~23 · 30~33 · 40~45 · 51~54 · 63 · 64 · 70~76 · 80~83)만 본문에 둔다. 루트 슬라이스는 `F003-v2-s2-plan-server-slice.md`(`feat/f003-v2-s2-plan-server`)다.

## Data Definition

### 컨텍스트 배치

| 계층 | 내용 |
|---|---|
| domain | `WeeklyPlan` Aggregate · `BandMultiplier` VO · `BaseAmount` VO · `PlanSettingsStore` · `BandPresetStore` · `ExecutionStore` · `IndicatorSource`(Port) · `TrackRecordSource`(Port) · `policy/{band,weekBoundary,execution,baseAmount,monthlySummary}` |
| application | `GetWeeklyPlan` · `CreateWeeklyPlans` · `CompleteWeeklyPlan` · `GetPlanSettings` · `UpdatePlanSettings` · `GetMonthlySummary` |

- 자산은 BTC · 코스피다. 관문이 실패하면 배수는 1.0(정액)이다. 범위는 0~3이다(`src/plan/domain/policy/weekPlan.ts:15`).
- `indicator` 컨텍스트 · 밴드 엔진 · Puell · CAPE · 바이낸스 · 환율 · LLM 근거 문장은 만들지 않는다.
- 시험은 `src/plan/domain/__tests__/plan.test.ts` · `application/__tests__/planUseCases.test.ts`다.

### 금액 계산 (FR-5 · FR-8)

| 항목 | 동작 |
|---|---|
| 금액 (FR-5) | `weeklyBaseKrw × multiplier`를 1,000원 단위로 반올림한다(`domain/policy/amount.ts:15 · 54`, 시험 `plan.test.ts:94-99`) |
| 배수 0 (FR-8) | `amountKrw: 0` + `reasonCode`(넷)만 준다. 매도 지시 · 부분 익절 문구는 없다. 부분 익절은 F004 추천 카드의 몫이다 |

### 3종 게이트 (FR-10 ~ FR-12)

| 항목 | 동작 |
|---|---|
| 판정 (FR-10) | 응답에 `renderable` + `blockedReason`을 담는다(`domain/policy/bandCard.ts:12` `bandCardGate`, 시험 `plan.test.ts:234-244`) |
| `blockedReason` 값 | `band_missing` · `indicator_missing` · `track_record_missing` · `failure_cases_missing` |
| 카드 (FR-11) | 3종 중 하나라도 없으면 카드를 그리지 않는다(`renderable: false`) |
| 금액 (FR-12) | 게이트 차단은 에러가 아니다. 금액은 그대로 준다(FR-22 정신) |

### 폴백 (FR-20 ~ FR-23)

| 상황 | 결과 |
|---|---|
| 그 주 예측 행이 없다 (FR-20 · FR-21) | 배수 1.0(정액) + `fallback`. 추정값을 만들지 않는다(`weekPlan.ts:15 · 24`, 시험 `plan.test.ts:134-145`) |
| 이번 주 예측 회차 전이다 | 굳히지 않고 `band_pending`. 회차 뒤 그 배수로 굳는다 |
| 지표 소스 전체 실패 (FR-22) | 기본액을 그대로 제시한다 |
| 폴백 상태 (FR-23) | 계획에 스냅샷한다. 나중에 "왜 1.0이었나"를 설명할 수 있다 |

### 주 경계와 주 생성 (FR-30 ~ FR-33)

| 항목 | 동작 |
|---|---|
| `weekOf` (FR-30) | 그 주의 KST 월요일 날짜(`domain/policy/weekBoundary.ts:29`) |
| 경계 (FR-31) | 일요일 23:59 매수는 그 주, 월요일 00:01은 다음 주. 시험 `plan.test.ts:77-86`으로 고정 |
| 주 생성 (FR-32) | 읽을 때 멱등하게 채운다(`application/lib/syncWeeks.ts:24`, `ON CONFLICT DO NOTHING` — `infrastructure/PrismaExecutionStore.ts:56`). 동시 15요청에도 중복 0 |
| 열지 않은 지난 주 | `skipped`. 그 주 예측 행이 있으면 그 배수, 없으면 정액 |
| 주기 (FR-33) | 주 단위 고정이다. 격주 · 월은 열지 않는다 |

### 실행 기록 (FR-40 ~ FR-45)

| 항목 | 동작 |
|---|---|
| 기록 방식 (FR-40) | 수동 체크(`[이번 주 적립 완료]`)만. 원장 자동 매칭은 없다(`ADR-002`) |
| 금액 (FR-41) | 심볼별 `executedKrw`를 받는다. 생략하면 `plannedKrw`로 기록한다. 음수이거나 그 자산 주간 기본액 × 10을 넘으면 422 `PLAN_EXECUTION_INVALID` |
| 기록 시각 (FR-42) | `recordedAt`만 기록한다. `PortfolioTransaction`을 읽지 않는다 |
| 미실행 (FR-43) | `skipped`. 비난 문구 없이 코드와 수치만 준다 |
| 연속 · 누적 (FR-44) | 연속 주차와 누적액을 계산한다. 점수 · 등급은 없다 |
| 건너뜀 수 (FR-45) | 최근 12주 중 `skipped` 수를 센다 |
| 체크 대상 | 이번 주만. 지난 주는 422 `PLAN_WEEK_NOT_CURRENT` |
| 설정 전 | 422 `PLAN_NOT_CONFIGURED` |

시험은 `plan.test.ts:174-195`, 코드는 `domain/policy/execution.ts:10 · 31`이다.

### 김프 값 (FR-51 ~ FR-54)

김프 값은 예측 배치가 만든다. 서버는 받아서 아래만 한다.

| 항목 | 동작 |
|---|---|
| 원화 비용 (FR-51) | 이번 주 적립액 중 프리미엄 비용을 원화로 환산한다 |
| 임계 문구 (FR-52) | `≥ +3%` 고비용, `≤ −2%` 저비용. 사실 서술만 한다. 서버는 `level` 코드만 주고 문장은 화면이 만든다 |
| 차익거래 (FR-53) | 안내하지 않는다 |
| 실패 (FR-54) | 김프만 `null`로 두고 적립 숫자는 유지한다 |

코드는 `bandCard.ts:34-49`, 시험은 `plan.test.ts:247-260`이다.

### 근거 (FR-63 · FR-64)

| 항목 | 동작 |
|---|---|
| 형태 (FR-63) | 코드 + 수치만 준다(`reasonCode` 넷). LLM은 쓰지 않는다 |
| 표현 (FR-64) | 확신 표현 · 목표주가는 없다 |

### 기본액 설정 (FR-70 ~ FR-76)

설정 화면은 F006 소유다. 여기서는 값 · 검증 · 환산을 정한다. 온보딩 3단계(B12)도 같은 유스케이스를 쓴다.

| 항목 | 동작 |
|---|---|
| 입력 (FR-70) | 사용자가 바꾸는 값은 월 적립액(`monthlyBaseKrw`) 하나다. 자산별 몫은 월 적립액 × 기본 배분(서버 설정값) |
| 환산 (FR-71) | 주간 기본액 = 자산별 월 몫 × 12 ÷ 52, 1,000원 단위 반올림. 환산은 `policy/baseAmount` 한 곳에서만 한다(`amount.ts:35`). 프론트 · BFF는 환산하지 않는다 |
| 검증 (FR-72) | 정수 · 1,000원 단위 · 하한 10,000원 · 상한 100,000,000원(설정값). 위반은 422 `PLAN_BASE_AMOUNT_INVALID` + `field` · `min` · `max`(`amount.ts:19`) |
| 밴드 입력 (FR-73) | 본문에 `bandConfig` · `thresholds` · `multipliers` 키가 있으면 422 `PLAN_BAND_READ_ONLY`. 조용히 무시하지 않는다(`domain/policy/readOnlyKeys.ts:7`) |
| 밴드 표 (FR-74) | 조회 응답에 읽기 전용으로 담는다. `editable: false` + 사유 코드 `hit_rate_on_default_band` |
| 반영 시점 (FR-75) | 저장은 다음 주 계획부터 반영한다(`DB-REQ-014` FR-41). 사용자 `PlanSettings`가 0건인 첫 저장은 그 주 계획을 즉시 만든다(`DB-REQ-014` FR-45 · B12, `application/UpdatePlanSettings.ts:43`) |
| 유스케이스 (FR-76) | 첫 저장과 수정은 같은 `UpdatePlanSettings`(upsert)다. 온보딩 전용 엔드포인트는 없다 |

### 이번 달 적립 합계 (FR-80 ~ FR-83)

목표 화면 상단(B20)의 숫자를 서버가 만든다(`domain/policy/monthlySummary.ts:23`, 시험 `plan.test.ts:204-226`).

| 항목 | 값 |
|---|---|
| `executedKrw` (FR-80) | 그 달(KST)에 `weekOf`가 속한 `executed` 행의 `executedKrw` 합 |
| `plannedKrw` (FR-81) | 같은 행들의 `plannedKrw` 합. `monthlyBaseKrw`(설정값)도 함께 준다 |
| 진행 (FR-82) | `progressPct` = `executedKrw ÷ plannedKrw`(계획 0이면 `null`) · `daysLeft`(KST 말일까지) · `executedWeeks` · `totalWeeks`. 모두 서버가 계산한다 |
| 문구 (FR-83) | 달성 · 미달성 평가 문구는 없다. 코드 + 수치만 준다 |

### 선행과 소유

- 선행: `SRV-REQ-006`(DDD) · `DB-REQ-013`~`016`.
- 화면 소유: 설정 화면 · 온보딩은 F006, 목표 화면은 F000/F006이다. 이 REQ는 값 · 검증 · 환산만 가진다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 본문을 v2 기준으로 정리했다. 머리 블록(2026-11-19 순서 2)과 "정리 2026-11-19 — FR 대조" 표의 결과다. 시험은 `src/plan/domain/__tests__/plan.test.ts` · `application/__tests__/planUseCases.test.ts`, 실화면(순서 3)은 `FE-REQ-022` 체크리스트에서 닫혔다. 미충족 없음, 판정 done.
  - 대체된 FR(본문에서 뺌): FR-1~4 · 6 · 13 · 14는 예측(`FC-REQ-029`)으로 대체 — 밴드 · 관문 · 성적 · 실패 사례는 예측이 만들고 서버는 범위 0~3 · 관문 실패 1.0만 가진다. FR-7(국내 `excluded`)은 코스피가 대상이라 폐기. FR-46은 2026-09-21 삭제. FR-50 · 55 · 56(김프 계산 · 30초 캐시 · 디페그)은 서버가 김프를 계산하지 않아 대상이 없다. FR-60~62(LLM 근거 문장 · 규칙 문장 폴백)는 LLM 0으로 대체. FR-77(자산별 `enabled`)은 배분 읽기 전용(v2)이라 범위 밖(글로벌 플랜 "배분 편집 · 사용 뒤").
  - 옛 밴드 값(폐기, 기록용): BTC MVRV Z 5밴드 `Z < 0` 3.0x · `0 ≤ Z < 2` 2.0x · `2 ≤ Z < 5` 1.0x · `5 ≤ Z < 7` 0.5x · `Z ≥ 7` 0.0x(2011 · 2015 · 2018 · 2022 사이클 바닥). 미국주식 CAPE 백분위 `< 20p` 3.0x · `20~50p` 2.0x · `50~80p` 1.0x · `80~95p` 0.5x · `≥ 95p` 0.25x. 옛 폴백은 "지표 3일 이상 결측 → 1.0x + `fallback: true` · `staleDays`". 옛 게이트는 `trackRecordId`(필수). 옛 실패 이력 최소 항목은 MVRV Z 바닥 4/4 · 2025-10 톱 미검출(이후 −52%). 옛 `indicator` 컨텍스트는 `IndicatorSnapshot` VO · `IndicatorTrackRecord` Aggregate · `SnapshotStore` · `TrackRecordStore` · `IndicatorProbe`(Port) · `CollectIndicators` · `GetLatestIndicator` · `GetTrackRecord` · `api/{IndicatorSnapshotQuery, IndicatorTrackQuery}`.
  - 옛 김프: 업비트 `KRW-BTC` vs 바이낸스 `BTC-USDT`(환율 환산), TTL 30초 인메모리 캐시.
  - 배경: `ADR-006` · `ADR-002`(원장 자동 매칭 삭제) · 2026-10-29 전수 조사 — F004 3종 게이트가 `IndicatorTrackRecord` · `signalTypes` GIN에 의존한다는 전제는 사실이 아니다. F004는 판단 · 추천 스냅샷 원장에서 실패사례를 읽는다(`SRV-REQ-024` FR-105 · 134 · 176, `GetCoachDetail.ts`).
  - 열린 질문(당시): 지표 데이터 소스 미확정(`DB-REQ-013`), 파워로 1.25x 레짐, USDT/USD 디페그(FR-56), 국내 밸류에이션 지표, 격주/월 주기, 기본 배분(BTC : S&P500 ETF) 비율, 기본액 하한 · 상한(10,000원 · 100,000,000원)은 제안값이라 사용자 확인 필요.
  - 연동 삭제: `SRV-REQ-012`(F001)은 2026-09-21 삭제(`ADR-002`).
  - 옛 구현 세부(기록용): 정책 모듈 `policy/band` · `policy/execution` · `policy/weekBoundary` · `policy/monthlySummary`, 옛 입력 `BandPreset.rowsJson`(`BandPreset` 전역 프리셋, 사용자별 `bandConfigJson`은 D9로 폐기), 경계 시험 `Z = 0`·`2`·`5`·`7`과 ±0.01, `MatchExecutions` 삭제(`ADR-002`), 옛 `?dcaSource=plan`(F001 삭제로 폐기), `indicator/application/api`를 `coach`(F004)가 소비하는 구조(폐기), 월 1,300,000원 → 주간 기본액 합 300,000원 · 375,000원 예시("이번 주 BTC에 375,000원"), 옛 `degraded`(디페그 감지), 옛 자산별 `enabled: false` 멈춤, `kimchi-premium` 모듈, 목표 화면 스토리보드 `goals` n1, 저장 반영 시점 코드 `amount.ts:39`. FR-13 · FR-14 · FR-55 · FR-61 · FR-62는 위 대체 항목에 속한다.
- **2026-11-26**: S4a 파일만 걸침 — plan 정책 · 경로가 Kotlin 으로 옮겨 간 자리(머리 주석). 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 남은 FR 없음(FR-77 은 v2 배분 읽기 전용으로 대체 · 실화면은 순서 3 에서 닫힘). in-progress → done
- **2026-11-19**: F003 v2 순서 2 구현(`feat/f003-v2-s2-plan-server`) — `src/plan` 4층 · 머리 블록(v2 차이). to-do → in-progress. 루트 `F003-v2-s2-plan-server-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. FR-1·2(D9 전역 읽기 전용 밴드), FR-40~42(수동 체크만 — ADR-002 · B20) 개정, FR-46 삭제. FR-70~77(기본액 설정 · 온보딩 저장 — D9 · B12), FR-80~83(이번 달 적립 합계 — B20) 추가
