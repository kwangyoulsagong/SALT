---
id: SRV-REQ-200
split_from: SRV-REQ-046
feature: F013
area: server
kind: API
title: 가계부 > 예산과 홈 카드 API
priority: high
labels: [API 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

예산 설정과 홈 요약 카드 API 를 정의한다.

예산 방식은 50:30:20, 봉투, 통장 쪼개기 세 가지다. 예산은 통째로 바꾸고 경고나 차단 값은 없다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 기록만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### GET /api/household/budget

예산이 없으면 `data` 가 `null` 이다.

### PUT /api/household/budget

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `method` | O | `50_30_20`, `envelope`, `account_split` |
| `income` | 조건 | 50:30:20 과 통장 쪼개기에 필요 |
| `envelopes` | 조건 | 분류 키별 금액. 통장 쪼개기는 `spending`, `saving`, `emergency` |

| 필드 | 설명 |
|---|---|
| `method`, `income`, `savingsShare` | 방식과 소득, 저축 몫 |
| `salaryShare` | 통장 쪼개기의 급여 통장 몫(소득에서 세 통장을 뺀 값). 저장하지 않는다 |
| `envelopes` | `[{ key, amount }]` 저장한 값 그대로 |
| `total` | 지출이 드는 봉투 합 |
| `updatedAt` | 바꾼 시각 |

### GET /api/household/home-card

`{ month, spent, count, remaining, landing }`.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `BUDGET_METHOD_INVALID`, `BUDGET_INCOME_REQUIRED`, `BUDGET_ENVELOPES_REQUIRED`, `BUDGET_SPENDING_REQUIRED` | 필수 값 |
| 400 `BUDGET_CATEGORY_UNKNOWN`, `BUDGET_ACCOUNT_UNKNOWN` | 모르는 키 |
| 400 `BUDGET_AMOUNT_TOO_LARGE`, `BUDGET_ENVELOPES_TOO_MANY` | 상한 |
| 400 `BUDGET_SPLIT_OVER_INCOME` | 통장 세 개의 합이 소득 초과 |

---

## API Integration

### 1. 통장 쪼개기

| 항목 | 동작 |
|---|---|
| 지출 배분 | 반복 템플릿 지출은 급여 통장, 나머지는 생활비 통장에서 나간 것으로 센다 |
| 저축, 비상금 | 지출이 들지 않는 항목 |
| 보관한 분류 | 지금 예산에 이미 있던 봉투는 그 분류를 보관해도 다시 저장할 수 있다 |
| 홈 카드 쿼리 | 6회 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-7, FR-18
- **2026-11-05**: 통장 쪼개기 추가
- **2026-11-04**: 예산과 홈 카드 구현
