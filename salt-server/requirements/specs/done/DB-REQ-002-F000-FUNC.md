---
id: DB-REQ-002
feature: F000
area: db
kind: FUNC
title: "공통 > 데이터 정책 > 값 타입 스키마 정의"
priority: high
labels: [스키마 정의, 공통]
created: 2026-09-09
revised: 2026-12-03
source: FEATURE-000, 글로벌 플랜 11절
---

## Summary

새로 만드는 모든 모델의 금액, 수량, 비율, 시각, JSON 칼럼 규칙을 정의한다.

금액은 `Decimal(38, 10)`, 수량은 `Decimal(38, 18)`, 비율과 환율은 `Decimal(18, 8)`로 저장한다. 시각은 UTC로 저장하고, 반올림은 응답 직전에 한 번만 한다.

---

## Data Definition

### 숫자 타입

| 종류 | 타입 |
|---|---|
| 금액(원화, 달러) | `Decimal(38, 10)` |
| 수량 | `Decimal(38, 18)` |
| 비율, 환율 | `Decimal(18, 8)` |

- 수량 목표 `Goal.targetQuantity`도 `Decimal(38, 18)`이다.
- 기존 `Float` 칼럼(`PortfolioTransaction`의 `price`, `quantity`, `fee`, `totalAmount`와 `PortfolioHolding`)은 타입을 바꾸지 않고, 계산할 때 `Decimal`로 바꿔 읽는다.

### 반올림

| 시점 | 규칙 |
|---|---|
| 저장 | 반올림하지 않은 값을 저장한다 |
| 응답 | 응답 직전에 한 번만 원 단위로 반올림한다(HALF_UP) |

### 시각

| 값 | 규칙 |
|---|---|
| 모든 `DateTime` | UTC로 저장한다 |
| `weekOf` | 한국 시간 월요일 00:00 기준 날짜 |
| 지표 `asOf` | 날짜까지만 저장한다 |

- 예: 일요일 23:59 매수와 월요일 00:01 매수는 서로 다른 주에 속한다.

### JSON 칼럼

| 용도 | 규칙 |
|---|---|
| 화면에 보여 줄 값 | `Json` 칼럼에 담을 수 있다(`seriesJson`, `bandConfigJson`, `hitsJson`, `missesJson`, `scopesJson`, `cipherMeta`) |
| 검색, 정렬, 합계에 쓰는 값 | 따로 칼럼을 만든다 |
| 새 코드 | `payload` JSON을 조건으로 찾는 쿼리를 추가하지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~6, FR-20~23, FR-30~32 이 파일 · FR-10~13, FR-40~42 `DB-REQ-002-02` · FR-50~54, FR-60~62 `DB-REQ-002-03` · 폐기 FR-6, FR-21, FR-52
  - 관련: `DB-REQ-001`, `DB-REQ-003`, `DB-REQ-004`, `DB-REQ-006`, `DB-REQ-013`, `DB-REQ-017`, `DB-REQ-021`, `FEATURE-001`, `SRV-REQ-027`
- **2026-11-19**: 정리 · done
- **2026-10-29**: 전수 조사
- **2026-09-21**: `ADR-002` 반영
