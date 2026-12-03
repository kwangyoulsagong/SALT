---
id: SRV-REQ-022
feature: F003
area: srv
kind: DATA
title: "플랜 > 밸류에이션 밴드 적립 데이터 정의 (컨텍스트 · 예측 뷰 읽기 · 조회 묶음)"
priority: high
labels: [스키마 정의, 플랜, ddd, infrastructure, worker, indicator, binance, kimchi]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F003 `plan` 컨텍스트가 어떤 데이터를 어디서 읽고 어디에 쓰는지 정의한다. 구조, 예측 뷰 읽기, 설정 · 실행 행, 조회 묶음이 범위다.

지표 수집 · 김프 계산은 서버가 하지 않는다. 워커 0 · 외부 클라이언트 0이고 예측 배치가 만든다(`FC-REQ-029`, `ADR-007`). 서버는 `forecast.v_accumulation_band`(자산마다 최신)와 `v_accumulation_band_week`(주별 — 지난 주 마감용)를 뷰로만 읽는다(`PrismaBandReader`). 루트 슬라이스는 `F003-v2-s2-plan-server-slice.md`(`feat/f003-v2-s2-plan-server`)다.

## Data Definition

### 컨텍스트 구조

```
src/plan/
├── domain/          WeeklyPlan · BandMultiplier VO · policy/{band,weekBoundary,execution,baseAmount,monthlySummary}
│                    ports.ts (BandReader · ExecutionStore · settings)
├── application/     GetWeeklyPlan · CreateWeeklyPlans · CompleteWeeklyPlan
│                    GetPlanSettings · UpdatePlanSettings · GetMonthlySummary
│                    lib/syncWeeks.ts
├── infrastructure/  PrismaBandReader · PrismaExecutionStore · PrismaPlanSettingsStore
└── presentation/    plan.routes · controller · dto/
```

| 항목 | 내용 |
|---|---|
| 컨텍스트 | `plan` 하나. `indicator` · `fx` 컨텍스트는 없다 |
| 도메인 순수성 (FR-2 · FR-6) | `src/plan/domain`은 `@prisma/client` · `express` · `axios`를 import하지 않는다. `infrastructure/index.ts`는 없다. `test:layer-check`로 센다 |
| 외부 호출 | 없다. 예측 뷰를 직접 읽는다(`src/plan/infrastructure/PrismaBandReader.ts`) |

### 예측 뷰 읽기

| 뷰 | 읽는 내용 | 용도 |
|---|---|---|
| `forecast.v_accumulation_band` | 자산마다 최신 한 행 | 이번 주 배수 · 밴드 표(`bands` — 사전등록 밴드 표 그대로) |
| `forecast.v_accumulation_band_week` | 주별 행 | 지난 주 마감 |

- 서버 · 프론트에 임계 상수는 0이다. 밴드 표는 예측 행 `bands`에서 온다.
- 자산마다 최신을 한 번에 읽는다(`PrismaBandReader.ts:108`).

### 설정 · 실행 행

| 항목 | 내용 |
|---|---|
| 월 적립액 | 사용자 `plan_settings`에 둔다 |
| 이전 월 적립액 | `plan_settings.previous_monthly_base_krw` |
| 적용 주 | `plan_settings.effective_week` — 저장은 다음 주부터, 첫 저장은 그 주부터(`SRV-REQ-020` FR-75) |
| 실행 행 | `WeeklyPlanExecution`. 유니크 `(userId, weekOf, symbol)`, 읽을 때 채움은 `ON CONFLICT DO NOTHING`(`infrastructure/PrismaExecutionStore.ts:56`) |
| 지난 주 마감 | 한 문장(`infrastructure/PrismaExecutionStore.ts:70`) |
| 쓰기 방식 | 행마다 흩지 않고 한 문장씩(`noParallelRowWrites`) |
| 원장 | `plan`이 거래 이벤트를 구독하지 않는다. `PortfolioTransaction` 생성 · 수정이 `WeeklyPlanExecution`을 바꾸지 않는다(FR-50). `matchedTransactionId` 컬럼은 없다(`DB-REQ-013` FR-11) |
| 밴드 프리셋 | `BandPreset`은 없다. 쓰기 메서드 없는 읽기 전용 설계(D9)는 예측 행 `bands`로 대체됐다 |

### 조회 묶음 (FR-30 ~ FR-32)

| 조회 | 내용 |
|---|---|
| Port (FR-30) | `BandReader` · `ExecutionStore` · settings를 `domain` Port로 선언한다(`src/plan/domain/ports.ts`) |
| 최신 밴드 (FR-31) | 자산마다 최신을 한 번에 읽는다. N+1 0건 |
| 연속 주차 (FR-32) | 누적액 때문에 시작 주부터 읽는다(`application/lib/syncWeeks.ts:30`). 실측 Seq Scan 0.08~0.15ms |
| 이번 달 합계 | `(userId, weekOf BETWEEN 월초 AND 월말)` SUM(B20) |

### 워커

없다. 주 계획은 읽을 때 채우고(`SRV-REQ-020` FR-32) 지난 주는 한 문장으로 마감한다. 서버 안 스케줄러 · 외부 지표 호출 · 큐는 쓰지 않는다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 본문은 머리 블록(2026-11-19 순서 2)과 "정리 2026-11-19 — FR 대조" 결과를 기준으로 정리했다. 남은 FR 없음, 판정 done.
  - 대체된 FR(본문에서 뺌): FR-1 · 3 · 4 · 5(`indicator` · `fx` 컨텍스트 · ACL 이름 `IndicatorAdapter` · `TrackRecordAdapter` · `IndicatorTrackQuery` 공개 — 예측 뷰 직접 읽기로), FR-10~16(`IndicatorProbe` Port · 레지스트리 · API 키 · 타임아웃 + 지수 백오프 3회 · 대체 지표 · 소스 없는 지표 미수집 — `FC-REQ-029`), FR-20~25(김프 `KimchiPremiumCalculator` · 업비트 `KRW-BTC` + 바이낸스 `BTC-USDT` + USD/KRW 환율(`kind: 'current'`) · TTL 30초 인메모리 · USDT/USD ±1% 디페그 `degraded` · 바이낸스 주문 API 0 — 예측 배치가 저장), FR-32(최근 12주만 → 누적액 때문에 시작 주부터), FR-40~47(워커 — `indicator-sync.worker` 일 1회 06:00 KST `@@unique([indicator, asOf])` upsert · `weekly-plan.worker` 주 1회 월 07:00 KST `@@unique([userId, weekOf, symbol])` upsert · carry-forward · `staleDays` · 총 10초 이내 · LLM 워커와 다른 큐 · `shared/infrastructure` 스케줄러 — 읽을 때 채움과 지난 주 마감 한 문장으로), FR-50~53(2026-09-21 삭제 — `LedgerImportedEvent` · 주간 매칭 · `ledger` 공개 API · `matchedTransactionId`), FR-60 · 61(`BandPreset` 읽기 전용 Port · 전역 프리셋 2행 메모리 캐시 — 예측 행 `bands`로).
  - 옛 Projection: `IndicatorLatestProjection.byName` `(indicator, asOf DESC) LIMIT 1` × N · `StreakProjection.recentWeeks`(최근 12주 `WeeklyPlanExecution` 집계) · `ExecutionMatchProjection.candidates`(2026-09-21 삭제, ADR-002 · B20) · `MonthlySummaryProjection.byMonth`(B20).
  - 옛 소스 후보(미확정): MVRV Z · Puell Multiple — LookIntoBitcoin · CryptoQuant · Glassnode. CAPE — Shiller 데이터 · GuruFocus · multpl.
  - 구현: `src/plan/infrastructure/PrismaBandReader.ts` · `forecast.v_accumulation_band` · `v_accumulation_band_week`. `GetKimchiPremium` · `api/{WeeklyPlanQuery, WeeklyPlanView}`는 옛 구조 표기다.
  - 배경: 2026-10-29 전수 조사 — 김프 선행 조건이 깨졌다. F006은 `FxRate`를 보류했고(`DB-REQ-021` FR-33) `fx` 컨텍스트도 없다. 반면 `forecast.market_signal`이 `kimchi_premium` · `fx_usdkrw`를 이미 저장한다. F004 3종 게이트가 `IndicatorTrackRecord` · `signalTypes` GIN에 의존한다는 전제는 사실이 아니다 — F004는 판단 · 추천 스냅샷 원장에서 실패사례를 읽는다(`SRV-REQ-024` FR-105 · 134 · 176, `GetCoachDetail.ts`).
  - 선행: `SRV-REQ-006` · `SRV-REQ-020` · `DB-REQ-013`~`016`. 옛 `fx` 소유는 `SRV-REQ-014`(F001, ADR-002로 삭제) → F006(`DB-REQ-021` · `SRV-REQ-028` · `SRV-REQ-030`). 옛 공개 소비: F004의 `SRV-REQ-026` ACL. 규칙: `ddd-infrastructure.md` · `workers-external.md`.
  - 열린 질문(당시): 지표 데이터 소스 확정(`DB-REQ-013`, 대체 지표 200일선 편차 — `PriceHistory`로 자체 계산), 디페그 기준 ±1%, `fx` 컨텍스트 소유, `weekly-plan.worker`가 06:00 지표 수집 실패 시(기본안: carry-forward 값으로 계획 + `fallback` 표시). 원장 매칭 여러 건 건은 2026-09-21 닫힘(ADR-002).
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 남은 FR 없음. in-progress → done
  - 폐기 FR 번호(위 묶음의 풀어쓴 목록): FR-12 · FR-13 · FR-14 · FR-15 · FR-16(외부 소스 · 키 · 백오프 · 트랜잭션 밖 · 대체 지표 · 미수집), FR-21 · FR-22 · FR-23 · FR-24 · FR-25(김프 환율 · 캐시 · 실패 시 `null` · 디페그 · 가격만 조회), FR-41 · FR-42 · FR-43 · FR-44 · FR-45 · FR-46 · FR-47(워커), FR-51 · FR-52 · FR-53(원장 매칭), FR-61(프리셋 메모리 캐시).
  - 옛 구조 · 규칙 표기: 두 컨텍스트 `src/plan` · `src/indicator`(`indicator/application/api`가 `IndicatorTrackQuery` 공개, `coach`가 소비), 층 `application` · `infrastructure`, `TransactionSource` Port · `TransactionAdapter` · `MatchExecutions` 금지(ADR-002), `BandPresetStore`(`save` · `update` 없음), `IndicatorProbe` Port `fetch(indicator: string): Promise<IndicatorValue>`, 워커 `indicator-sync` · `weekly-plan`(지난 주 `planned`를 `skipped`로 배치 마감), 도메인 import 검사 `grep -rn "@prisma/client|express|axios" src/{plan,indicator}/domain` = 0, 실행 행 적용 주 `effective_week`.
- **2026-11-19**: F003 v2 순서 2 — 워커 · 외부 연동 없이 예측 뷰 둘을 읽는 구조로(머리 블록). to-do → in-progress. 루트 `F003-v2-s2-plan-server-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. 원장 매칭 절(FR-50~53) 삭제·개정, FR-3·FR-30 개정(ADR-002 · B20). `BandPreset` 읽기 전용 FR-60·61 추가(D9). 월 합계 Projection 추가
