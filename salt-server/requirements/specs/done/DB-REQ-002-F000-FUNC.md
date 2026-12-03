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

새로 만드는 모든 모델이 따라야 하는 데이터 규칙을 정의한다.

이 규칙을 어기면 적립 배수, 코치 금액, 수량 목표 진행률이 티 나지 않게 틀린다. 지금은 `performance-database.md`와 `prisma-database.md`가 이 규칙을 이어받았다.

## Data Definition

### 금액과 수량 (FR-1~5)

| 종류 | 타입 |
|---|---|
| 금액 | `Decimal(38, 10)` |
| 수량 | `Decimal(38, 18)` (`Goal.targetQuantity` 포함) |
| 비율, 환율 | `Decimal(18, 8)` |

- 기존 `Float` 칼럼은 바꾸지 않고, 계산할 때 `Decimal`로 바꿔 읽는다.
- 반올림은 응답 직전에 한 번만 원 단위로 한다. 저장할 때는 반올림하지 않는다.

### 중복 막기 (FR-10~13)

- 밖에서 들어오는 데이터(지표, 시세, 뉴스)는 중복을 막는 유일 키가 있어야 한다.
- 주기 작업을 같은 시간대에 다시 돌려도 데이터가 늘지 않아야 한다.
- 기존 데이터는 식별자를 비워 두면 유일 키에 걸리지 않는다.
- 식별자는 바깥 시스템의 고정된 값만 쓴다. 행 번호를 섞지 않는다.

### 시각 (FR-20 · FR-22 · FR-23)

- 모든 시각은 UTC로 저장한다.
- 주의 기준일은 한국 시간 월요일이다.
- 지표 기준일은 날짜까지만 저장한다.

### JSON (FR-30~32)

- JSON 칼럼은 화면에 보여줄 값만 담는다(`seriesJson`, `bandConfigJson`, `hitsJson`, `missesJson`, `scopesJson`, `cipherMeta`).
- 검색, 정렬, 합계에 쓰는 값은 따로 칼럼을 만든다.

### 인덱스 (FR-40~42)

- 실제로 읽는 쿼리에 필요한 인덱스만 만들고, 실행 계획을 확인한다.
- 정렬하는 칼럼은 인덱스 끝에 둔다.
- 시간 순 데이터는 `(식별자, timeframe, timestamp)` 인덱스를 쓴다.

### 보존과 삭제 (FR-50 · FR-51 · FR-53 · FR-54)

- 거래 기록, 보유 내역, 가격 이력은 어떤 마이그레이션에서도 한 건도 사라지면 안 된다.
- 화면이 없다는 이유로 모델을 지우지 않는다.
- 사용자를 지우면 원장과 기록은 함께 지우고, 초대 코드 사용 기록은 사용자만 비운다.
- 거래소 API 키는 저장하지 않는다.

### 삭제할 때 (FR-60~62)

- 지우기 전에 코드에서 쓰는 곳이 없는지 검색하고, 백업을 만들어 복원해 본다.
- 마이그레이션 하나에는 목적 하나만 담는다.

### 없앤 항목 (FR-6 · FR-21 · FR-52)

- 세금 계산을 없애면서 함께 폐기했다(`ADR-002`).

### 관련 문서와 남은 질문

- `DB-REQ-001`, `DB-REQ-003`, `DB-REQ-004`, `DB-REQ-013`~`DB-REQ-021`, `SRV-REQ-027`.
- 기존 `Float` 칼럼 자체를 바꾸려면 별도 작업이 필요하다.

## Changelog

- 구현: `upsertCreateKeys.test.ts` · `GetSignalPerformance.ts` · drop 전 `pg_dump -Fc`, 마이그레이션 이름 `20260909_<purpose>`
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
