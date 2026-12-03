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

적립 계획에서 데이터가 항상 지켜야 하는 규칙을 정의한다.

표 구조는 `DB-REQ-013`에 있다. 지표를 모으는 일은 예측 쪽(`FC-REQ-029`)이 맡는다.

## Data Definition

### 주 단위 계획 (FR-10~12)

- 한 주, 한 자산에 계획은 하나다. 다시 만들어도 늘지 않는다.
- 주의 기준일은 한국 시간 월요일이다(`DB-REQ-002` FR-22).

### 실행 체크 (FR-13 · FR-14)

- 사용자가 직접 체크한 것만 실행으로 기록한다. 거래 기록을 보고 자동으로 바꾸지 않는다.
- 실행했으면 금액과 시각이 있고, 아니면 둘 다 비어 있다.

### 근거가 부족할 때 (FR-20 · FR-21 · FR-24)

- 근거, 성적, 실패 사례가 모두 없으면 배수 카드를 보여주지 않는다. 오류가 아니다.

### 배수 (FR-30 · FR-32~35)

- 배수는 0~3이다.
- 그 주 예측이 없으면 1배로 하고 대신 값을 썼다고 기록한다. 기본 금액은 항상 보여준다.
- 0배는 이번 주 계획 금액이 0원이라는 뜻이다. 팔라고 하지 않는다.

### 금액 (FR-40 · FR-41 · FR-43~45)

- 사용자가 바꾸는 값은 월 적립액 하나다.
- 주간 금액은 월 적립액 × 12 ÷ 52를 1,000원 단위로 반올림한다. 예: 월 1,300,000원이면 주 300,000원.
- 월 적립액을 바꾸면 다음 주부터 적용한다. 처음 저장할 때는 그 주 계획을 바로 만든다.

### 그때의 값 남기기 (FR-50~52)

- 계획을 만들 때의 지표 값을 함께 저장한다. 나중에 지표가 바뀌어도 지난 계획의 근거는 그대로다.

### 안 한 주 (FR-60~63)

- 안 한 주는 건너뜀(`skipped`)으로 기록한다.
- 서버는 코드와 숫자만 보낸다. 나무라는 말, 점수, 등급은 없다.

### 이번 달 합계 (FR-70~73)

- 이번 달에 속한 주 중 실행한 금액만 더한다.
- 계획 금액 합계는 월 적립액과 다를 수 있다.
- 진행률과 남은 일수는 서버가 계산한다.
- 계획이 없는 달은 0원이다. 오류가 아니다.

### 없앤 항목 (FR-1~5 · FR-22 · FR-23 · FR-31 · FR-42 · FR-46)

- 지표 수집 규칙은 예측 쪽으로 옮겼다.
- 밴드 설정 표와 실패 이력 표는 만들지 않았다. 코스피 하한은 미리 정해 둔 밴드를 따른다.

### 관련 문서

- `DB-REQ-013`(표 구조), `SRV-REQ-020`(구현).

## Changelog

- 구현: `src/plan/domain/policy/{bandCard,weekPlan,amount,execution,monthlySummary}.ts` · `ON CONFLICT DO NOTHING` · 배수 · 1,000원 · 월요일 · status CHECK
- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 이전 설계: 지표 3일 이상 결측이면 1.0x 폴백, 임계값 `Z >= 7`에서 0x, 배수 응답에 `trackRecordId` 필수, `DB-REQ-018` INV-4와 `IndicatorTrackRecord` 공유, `PlanSettings` · `IndicatorTrackRecord` 조회, `policy/baseAmount`
  - 당시 열린 질문: 수동 체크 취소 허용(기본안 그 주 안에서만), 스토리보드의 월 1,300,000원 → 주 325,000원(÷4) 표기는 ×12÷52와 어긋남, 주차 수동 지정, 0x 장기화 때 현금 안내는 하지 않음(`FEATURE-003`)
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 남은 FR 없음, done. 근거 `prisma/migrations/20261119300100_plan_weekly/migration.sql:46 · 56` · `src/plan/infrastructure/PrismaExecutionStore.ts:56`
- **2026-11-19**: F003 v2 순서 2 — 불변식을 DB 제약으로. 루트 `F003-v2-s2-plan-server-slice.md`
- **2026-10-29**: 전수 조사 — F004 는 판단 · 추천 스냅샷 원장에서 실패사례를 읽는다(`SRV-REQ-024` FR-105 · 134 · 176, `GetCoachDetail.ts`)
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영(`ADR-002` · D9 · B20). INV-10 · 11, FR-44~46, FR-70~73 추가. 원장 매칭(`matchedTransactionId`) 삭제
