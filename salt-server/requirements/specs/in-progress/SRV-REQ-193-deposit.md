---
id: SRV-REQ-193
split_from: SRV-REQ-045
feature: F012
area: server
kind: API
title: 저축 > 계산과 적립 API
priority: high
labels: [API 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
---

## Summary

저장 없는 양방향 계산과 적립 기록 API 를 정의한다.

금액과 기한으로 월 적립을, 금액과 월 적립으로 도달 달을 계산한다. 적립은 한 목표, 여러 목표 나눠 넣기, 챌린지 아낀 돈 보태기 세 가지다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 목표만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### POST /api/savings/calculate

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `targetAmount` | O | 0 초과 |
| `saved` | X | 이미 모은 돈, 기본 0 |
| `targetDate` | 조건 | 기한 방식 |
| `monthly` | 조건 | 있으면 월 적립 방식 |
| `includeInterest`, `annualRate` | X | 이율 0~30 |

```json
{ "state": "ok", "remaining": 9000000, "monthly": 750000, "months": 12, "reachMonth": "2027-11", "expectedInterest": 0,
  "assumptions": { "interestTaxRatePercent": "15.4", "interestOnSavedIncluded": false } }
```

| 필드 | 설명 |
|---|---|
| `state` | `ok`, `reached`, `deadline_too_close`, `not_reachable` |
| `monthly` | 원 단위 올림 |
| `expectedInterest` | 세후 단리, 원 단위 내림 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `GOAL_AMOUNT_INVALID` | 금액이 0 이하 |
| 400 `GOAL_MONTHLY_INVALID` | 월 적립이 0 이하 |
| 400 `GOAL_PLAN_REQUIRED` | 기한과 월 적립이 모두 없음 |

### POST /api/savings/goals/{id}/deposits

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `amount` | O | 0 초과 |
| `depositedOn` | X | 미래 날짜 불가 |
| `note` | X | 200자까지 |

201 로 갱신된 상세를 준다.

### POST /api/savings/deposits/split

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `total` | O | 나눈 합과 같아야 한다 |
| `parts` | O | `[{ goalId, amount }]`, 2개 이상, 같은 목표 한 번 |
| `depositedOn`, `note` | X | 공통 |

201 로 `{ splitGroupId, goals }` 를 준다.

### POST /api/savings/goals/{id}/challenge-deposits

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `amount` | O | 아낀 금액 |
| `depositedOn` | O | 아낀 날 |
| `savingId` | O | 아낀 돈 기록 id(UUID) |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `DEPOSIT_AMOUNT_INVALID` | 금액이 0 이하 |
| 400 `DEPOSIT_DATE_FUTURE` | 미래 날짜 |
| 400 `DEPOSIT_NOTE_TOO_LONG` | 메모 200자 초과 |
| 400 `SPLIT_TOO_FEW` | 나눈 곳이 2개 미만 |
| 400 `SPLIT_DUPLICATE_GOAL` | 같은 목표 두 번 |
| 400 `SPLIT_SUM_MISMATCH` | 합이 total 과 다름 |
| 400 `SAVING_ID_INVALID` | savingId 가 UUID 가 아님 |
| 404 `GOAL_NOT_FOUND` | 없거나 남의 목표 |
| 409 `DEPOSIT_SOURCE_USED` | 같은 아낀 돈이 다른 목표에 이미 쓰임 |

---

## API Integration

### 1. 적립 처리

| 항목 | 동작 |
|---|---|
| 잠금 | 목표 행을 id 순서로 잠근다 |
| 출처 | `manual`, `saved_by_challenge`, `imported_balance` 를 구분한다 |
| 달성 | 목표 금액에 닿으면 `savings.GoalReached` 를 목표마다 한 번 낸다 |
| 구간 | 적립 뒤 도달 구간을 다시 발행한다 |
| 챌린지 재시도 | 같은 `savingId` 를 같은 목표에 다시 보내면 새로 쓰지 않고 지금 상세를 준다 |

### 2. 계산 화면

- 만들기 화면은 입력이 멈춘 뒤 계산 API 를 부른다. 저장하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3, FR-4, FR-17
- **2026-11-04**: 챌린지 아낀 돈 보태기 추가
- **2026-11-03**: 계산과 적립 구현
