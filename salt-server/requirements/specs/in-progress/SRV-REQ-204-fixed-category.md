---
id: SRV-REQ-204
split_from: SRV-REQ-046
feature: F013
area: server
kind: API
title: 가계부 > 고정비와 분류 API
priority: high
labels: [API 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

고정비 후보 숨기기, 평소보다 큰 지출 표시, 사용자 분류 API 를 정의한다.

고정비 후보는 저장하지 않고 직접 입력 기록에서 매번 계산해 월 화면에 싣는다. 사용자 분류는 지우지 않고 보관한다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 기록만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### POST /api/household/fixed-costs/hide, POST /api/household/fixed-costs/show

`{ key }`. 월 화면이 준 후보 키를 그대로 보낸다.

| 후보 필드 | 설명 |
|---|---|
| `key`, `merchant`, `category`, `paymentMethod` | 후보 식별 |
| `lastAmount`, `previousAmount`, `increase` | 5% 이상 올랐을 때만 `increase` |
| `lastOn`, `nextOn`, `dayOfMonth`, `count` | 날짜와 횟수 |

### GET, POST /api/household/categories, PUT, DELETE /api/household/categories/{key}

목록은 `{ categories, limit }` 이다. 본문은 `{ name, bucket }` 이고 이름 1~12자, 묶음은 `needs` 또는 `wants` 다. `DELETE` 는 보관이다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `FIXED_COST_KEY_INVALID` | 서버가 준 키가 아님 |
| 400 `CATEGORY_NAME_*`, `CATEGORY_BUCKET_INVALID` | 이름과 묶음 |
| 404 `CATEGORY_NOT_FOUND` | 없거나 이미 보관 |
| 409 | 보관하지 않은 분류와 같은 이름, 20개 상한 |

---

## API Integration

### 1. 고정비와 이상치

| 항목 | 동작 |
|---|---|
| 표본 | 가맹점이 있는 정확한 직접 입력 120일 |
| 후보 | 간격 25~35일로 세 번 이상, 마지막 회차 40일 안, 이웃과 30% 안의 비슷한 금액 |
| 제외 | 숨긴 키, 반복 템플릿 이름 |
| 이상치 | 앞 90일 분류 중앙값의 3배 이상이고 표본 5개 이상이면 그 중앙값(`typicalAmount`)만 준다 |
| 이벤트 | 방금 적은 지출이 오른 후보의 마지막 회차면 가맹점과 달마다 한 번 `household.FixedCostIncreased`. 가맹점과 메모는 싣지 않는다 |

### 2. 분류

| 항목 | 동작 |
|---|---|
| 키 | 서버가 `u_` 와 12자리로 짓는다 |
| 보관 | 지난 지출, 봉투, 템플릿의 이름은 남는다. 새 지출, 새 봉투, 새 템플릿에는 못 쓴다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-12, FR-21, FR-22
- **2026-11-05**: 사용자 분류 추가
- **2026-11-04**: 고정비와 이상치 구현
