---
id: DB-REQ-002
feature: F000
area: db
kind: FUNC
title: "투자 > 데이터 정책 스키마 정의 (금액 타입 · 불변식 · 멱등 · 보존)"
priority: high
labels: [스키마 정의, db, policy, decimal, idempotency]
created: 2026-09-09
revised: 2026-12-03
source: FEATURE-000, 글로벌 플랜 11절
---

## Summary

DB-REQ-004 이후 모든 신규 모델이 따르는 **데이터 정책**(금액 타입 · 반올림 시점 · 멱등 키 · 시각 · JSON · 인덱스 · 보존)을 정의한다.

이 정책을 어기면 적립 배수 · 코치 금액 · 수량 목표 진행률이 조용히 틀린다. 상시 정책은 `performance-database.md` · `prisma-database.md`가 이어받았다(규칙이 주인).

## Data Definition

### 금액과 수량

| 대상 | 정책 |
|---|---|
| 신규 금액 컬럼 (FR-1) | `Decimal @db.Decimal(38, 10)`. 원화 · 달러 공통 |
| 신규 수량 컬럼 (FR-2) | `Decimal @db.Decimal(38, 18)`. 크립토 소수 8자리 + 여유. `Goal.targetQuantity`도 `Decimal(38, 18)` |
| 신규 비율 · 환율 컬럼 (FR-3) | `Decimal @db.Decimal(18, 8)` |
| 기존 `Float` 컬럼 (FR-4) | `PortfolioTransaction.price/quantity/fee/totalAmount` · `PortfolioHolding.*`은 타입을 바꾸지 않고 계산 경로가 읽을 때 `Decimal`로 승격한다 |
| 반올림 (FR-5) | 원 단위 정수, HALF_UP, **응답 직전 1회만**. DB에는 반올림하지 않은 값을 저장한다 |

### 멱등과 중복 방지

| 대상 | 정책 |
|---|---|
| 외부 유입 모델(지표 · 시세 · 뉴스) (FR-10) | `(source, sourceRef)` 또는 `(자연키, asOf)` 유니크 필수. 예: `IndicatorSnapshot` |
| worker가 쓰는 모델 (FR-11) | upsert 가능. 같은 시간 버킷 재실행이 row를 늘리지 않는다 |
| 기존 row (FR-12) | `sourceRef = null`은 유니크 위반이 아니다(Postgres NULL). 기존 데이터를 건드리지 않고 유니크를 추가한다 |
| `sourceRef` 값 (FR-13) | 외부 시스템의 안정된 식별자만. 행 번호 · 순번을 섞지 않는다 |

### 시각

| 대상 | 정책 |
|---|---|
| 모든 `DateTime` (FR-20) | UTC 저장 |
| `weekOf` (FR-22) | **KST 월요일 00:00** 기준 날짜 |
| 지표 `asOf` (FR-23) | 날짜(date) 단위. 하루 1회 수집 |

### JSON

| 항목 | 정책 |
|---|---|
| 용도 (FR-30) | 표시용 스냅샷 전용. 허용: `seriesJson` · `bandConfigJson` · `hitsJson` · `missesJson` · `scopesJson` · `cipherMeta` |
| 조건 · 정렬 · 집계 값 (FR-31) | 별도 컬럼으로 승격. `InvestmentInsight.payload.kind` → `kind` 컬럼(`DB-REQ-017`). 신호 성과(`GetSignalPerformance.ts`)는 `coach_recommendation_snapshots`를 읽는다 |
| 새 코드 (FR-32) | `payload` JSON 조건 쿼리를 추가하지 않는다 |

### 인덱스

| 항목 | 정책 |
|---|---|
| 신규 모델 (FR-40) | 읽는 쿼리를 스펙에 적고 그 쿼리를 덮는 인덱스만. `EXPLAIN` 결과를 checklist에 첨부 |
| 정렬 쿼리 (FR-41) | 정렬 컬럼을 인덱스 끝에(`@@index([userId, attributedPnl])` 형태) |
| 시계열 (FR-42) | `(자연키, timeframe, timestamp)` 복합 인덱스(`PriceHistory` · `TechnicalIndicator` 패턴) |

### 보존과 삭제

| 항목 | 정책 |
|---|---|
| 원장 3종 (FR-50) | `PortfolioTransaction` · `PortfolioHolding` · `PriceHistory`는 어떤 마이그레이션에서도 row 손실 0. 전후 `count(*)` 비교 |
| 화면 없는 모델 (FR-51) | 지우지 않는다(FEATURE-000 보류 판정) |
| `onDelete` (FR-53) | 원장 · 스냅샷 계열 `Cascade`, 발급 이력(`InviteCode.usedByUserId`) `SetNull` |
| 거래소 API 키 (FR-54) | 저장하지 않는다. `UpbitApiKey` 모델을 만들지 않는다 |

### drop 안전 절차

| 항목 | 정책 |
|---|---|
| drop 전 (FR-60) | 코드 참조 0을 grep으로 확인하고 결과를 마이그레이션 커밋 메시지에 남긴다 |
| 스냅샷 (FR-61) | `pg_dump -Fc` + 복원 테스트 1회. 경로를 커밋에 기록 |
| 단위 (FR-62) | 마이그레이션 1개 = 목적 1개. drop과 add를 섞지 않는다. 이름 `20260909_<purpose>` |

### 폐기한 번호

| 번호 | 사유 |
|---|---|
| FR-6 · FR-21 · FR-52 | `ADR-002`(원장 · 청구서 · 세금 삭제). 반올림 설정 `TaxLawConfig` · 세금 기준일 예외 · `YearEndPriceSnapshot` |

### 관련

| 대상 | 내용 |
|---|---|
| 짝 | `DB-REQ-001`(스키마) · `DB-REQ-003`(마이그레이션) |
| 적용 대상 | `DB-REQ-004` · `DB-REQ-013`~`DB-REQ-021` (`005`~`012`는 `ADR-002`로 삭제) |
| 소비 | `SRV-REQ-027`(성능)이 FR-40~42의 인덱스 근거를 검증 |
| 남은 질문 | 기존 `Float` 원장 컬럼의 `Decimal` 승격은 별도 REQ가 필요하다(`portfolio.service` · `profit-plan.service` · `behavior-coach.service` 영향) |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 사라진 Trace · 수용 기준: 신규 `Float` 0건(`grep "Float" schema.prisma`) · `indicator-sync` 3회 실행에 row 1건 · 일요일 23:59 매수 귀속 주차 · 스키마에 키 모델 0건 · row count 감사
- **2026-11-19**: 정리 · done — FR 대조(루트 `requirements/specs/done/WEB-perf-req-close-slice.md`, 브랜치 `feat/web-perf-close`)
  - FR-1~3 · 5 · 10~13 · 20 · 22 · 23 · 30~32 · 40~42 · 50 · 51 · 53 · 60~62 충족(대부분 `performance-database.md` · `prisma-database.md` 로 흡수), FR-4 충족, FR-6 · 21 · 52 · 54 대체
  - upsert 키 누락은 `upsertCreateKeys.test.ts` 가 센다. 날짜 경계는 `shared` 날짜 도우미(`ddd-shared.md`). F000 정리는 2026-10-30 에 끝남(`F000-legacy-cleanup`). 초대 · 인증은 Kotlin `identity`, 알림은 Kotlin `notification`(S2c · S3a)
- **2026-10-29**: 전수 조사 — `signal-performance.service` 는 없다. `kind` 승격 주인은 `DB-REQ-013` 이 아니라 `DB-REQ-017`
- **2026-09-21**: `ADR-002` 반영
  - 폐기: FR-6 · FR-21 · FR-52. 개정: FR-4(`DB-REQ-006` 삭제 — 계산 경로 승격만) · FR-10 · 13(CSV · 거래소 sync · 환율 수집 제거) · FR-54(키 암호화 저장 → 저장하지 않음)
  - `FEATURE-001` 4절(계산 정의)과 `CashFlow` · `FxRate` · `YearEndPriceSnapshot` · `PortfolioTransaction(source,sourceRef)` 제거, `Goal.targetQuantity` 추가
  - 이전 근거: `FEATURE-001` 의 `reconciliation.residual` ≤ 100원(무작위 300케이스) · 12/30 과 12/31 매도의 250만원 공제 경계
  - 근거 문서: `requirements/decisions/ADR-002-drop-ledger-invoice-tax.md` · `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
