---
id: DB-REQ-014
feature: F003
area: db
kind: FUNC
title: "플랜 > 밸류에이션 밴드 적립 데이터 불변식 스키마 정의"
priority: high
labels: [스키마 정의, db, invariant, idempotency, week-boundary, render-gate]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F003의 데이터 불변식(주차 경계 · 멱등 · 배수와 폴백 · 스냅샷 · 적립 합계)을 정의한다.

스키마는 `DB-REQ-013`이다. 지표 멱등 수집은 예측(`FC-REQ-029`)의 몫이다.

## Data Definition

### 불변식

| 불변식 | 지키는 장치 |
|---|---|
| INV-2 · INV-3 · FR-10 · FR-11 · FR-12 (`DB-REQ-002`): 주 × 자산당 1건, `weekOf`는 KST 월요일 | 유일 키 · 월요일 CHECK · `ON CONFLICT DO NOTHING` |
| INV-4 · FR-20 · FR-21 · FR-24: 3종이 없으면 배수 카드를 렌더하지 않는다. 차단은 오류가 아니다 | `src/plan/domain/policy/bandCard.ts` 게이트 |
| INV-5 · FR-30: 배수 0~3 | CHECK |
| INV-6 · FR-32 · FR-33 · FR-34: 그 주 예측 행이 없으면 1.0 + `fallback`. 기본액은 늘 제시 | `domain/policy/weekPlan.ts` |
| FR-35: 0배는 계획 금액 0이다. 매도 지시를 하지 않는다 | 계산 정책 |
| INV-7 · INV-11 · FR-40 · FR-41 · FR-43~45: 사용자가 바꾸는 값은 월 적립액뿐 | `domain/policy/amount.ts` · 1,000원 CHECK |
| INV-8 · FR-50 · FR-51 · FR-52: 처음 스냅샷을 지킨다. 지표가 갱신돼도 과거 근거가 바뀌지 않는다 | `ON CONFLICT DO NOTHING` |
| INV-9 · FR-60 · FR-61 · FR-62 · FR-63: 미실행은 `skipped`. 서버는 코드와 수치만, 비난 문구 · 점수 · 등급 0 | `domain/policy/execution.ts` |
| INV-10 · FR-70~73: 이번 달 적립 합계 | `domain/policy/monthlySummary.ts` |
| FR-13 · FR-14: 실행 기록은 수동 체크만. `PortfolioTransaction`을 읽어 상태를 바꾸지 않는다 | `executed_krw` · `recorded_at` · status CHECK |

### 금액 규칙

| 항목 | 규칙 |
|---|---|
| 주간 기본액 (FR-44) | `monthlyBaseKrw × 12 ÷ 52`, 1,000원 반올림. 서버만 환산. 예: 월 1,300,000원 → 주 300,000원 |
| 기본액 변경 (FR-41) | 다음 주부터. 과거 계획은 소급하지 않는다 |
| 첫 저장 (FR-45) | 그 주 계획을 즉시 넣는다 |

### 이번 달 적립 합계

| 값 | 규칙 |
|---|---|
| `executedKrw` (FR-70) | KST 기준 `weekOf`가 그 달인 `executed` 행의 합 |
| `plannedKrw` (FR-71) | 같은 행들의 계획액 합. 월 적립액과 다를 수 있다 |
| 진행률 · 남은 일수 (FR-72) | 서버가 계산 |
| 계획 0건 (FR-73) | 둘 다 0. 오류가 아니다 |

### 관련

| 대상 | 내용 |
|---|---|
| 선행 | `DB-REQ-013`(스키마) · `DB-REQ-002`(FR-22 주차 경계) |
| 구현 | `SRV-REQ-020` |

### 대체한 번호

| 번호 | 대체 |
|---|---|
| INV-1 · FR-1~5 | 지표 수집 멱등 · carry-forward · `staleDays` · 추정값 금지는 예측 몫(`FC-REQ-029`) |
| FR-22 · FR-23 | v1 시드(MVRV Z 바닥 4/4 · 2025-10 톱 미검출 −52%) · `signalTypes` 없음 |
| FR-31 | CAPE 없음. 코스피 하한은 사전등록 밴드(이전: BTC만 0x, CAPE 하한 0.25x) |
| FR-42 · FR-46 | `BandPreset` 시드 없음. 사전등록 `bands` |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 이전 설계: 지표 3일 이상 결측이면 1.0x 폴백, 임계값 `Z >= 7`에서 0x, 배수 응답에 `trackRecordId` 필수, `DB-REQ-018` INV-4와 `IndicatorTrackRecord` 공유, `PlanSettings` · `IndicatorTrackRecord` 조회, `policy/baseAmount`
  - 당시 열린 질문: 수동 체크 취소 허용(기본안 그 주 안에서만), 스토리보드의 월 1,300,000원 → 주 325,000원(÷4) 표기는 ×12÷52와 어긋남, 주차 수동 지정, 0x 장기화 때 현금 안내는 하지 않음(`FEATURE-003`)
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 남은 FR 없음, done. 근거 `prisma/migrations/20261119300100_plan_weekly/migration.sql:46 · 56` · `src/plan/infrastructure/PrismaExecutionStore.ts:56`
- **2026-11-19**: F003 v2 순서 2 — 불변식을 DB 제약으로. 루트 `F003-v2-s2-plan-server-slice.md`
- **2026-10-29**: 전수 조사 — F004 는 판단 · 추천 스냅샷 원장에서 실패사례를 읽는다(`SRV-REQ-024` FR-105 · 134 · 176, `GetCoachDetail.ts`)
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영(`ADR-002` · D9 · B20). INV-10 · 11, FR-44~46, FR-70~73 추가. 원장 매칭(`matchedTransactionId`) 삭제
