---
id: SRV-REQ-205
split_from: SRV-REQ-046
feature: F013
area: server
kind: API
title: 가계부 > 사람 장부와 리볼빙 API
priority: high
labels: [API 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

경조사 같은 사람 장부와 카드 리볼빙 추정 API 를 정의한다.

사람 이름은 민감 정보라 이벤트와 로그에 남기지 않는다. 리볼빙은 사용자가 적은 명세서로 새로 쓰는 돈 없이 냈을 때를 추정하며 지시나 경고는 없다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 기록만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### GET /api/household/people?year=&person=

`{ year, person, people, entries, envelope, gave, received, occasions, today, yearMin, yearMax }`. `people` 은 사람별 `{ person, gave, received, count, lastOn }`, `envelope` 은 `{ year, amount, gave, remaining }` 이다.

### 장부 쓰기

| 경로 | 본문 |
|---|---|
| `POST /people/entries`, `PUT /people/entries/{id}` | `{ person, direction(gave\|received), amount, occasion, happenedOn?, memo? }` |
| `DELETE /people/entries/{id}` | 없음 |
| `PUT`, `DELETE /people/envelope/{year}` | `{ amount }` |

### GET /api/household/revolving

`{ open, ended, limit, canAdd, ratioMin, ratioMax, rateMax, monthMin, monthMax, horizonMonths, assumption }`. `open` 은 `{ plan, charges, feeTotal, balanceAtEnd, horizonEnd }` 이고 `assumption` 은 `no_new_use` 다.

### 명세서 쓰기

| 경로 | 본문 |
|---|---|
| `POST /revolving`, `PUT /revolving/{id}` | `{ label?, balance, payRatio, annualRate, statementMonth }` |
| `POST /revolving/{id}/end` | 없음 |

모든 경로 앞에 `/api/household` 가 붙는다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `PERSON_*`, `ENVELOPE_AMOUNT_*` | 장부 입력 |
| 400 `REVOLVING_BALANCE_*`, `REVOLVING_RATIO_INVALID`, `REVOLVING_RATE_INVALID`, `REVOLVING_MONTH_*`, `REVOLVING_LABEL_*` | 명세서 입력 |
| 404 `PERSON_ENTRY_NOT_FOUND`, `REVOLVING_NOT_FOUND` | 없거나 남의 것 |
| 409 `REVOLVING_ENDED`, `REVOLVING_LIMIT_REACHED` | 끝낸 명세서 고치기, 끝내지 않은 5장 |

---

## API Integration

### 1. 사람 장부

| 항목 | 동작 |
|---|---|
| 입력 | 이름 20자, 메모 100자, 날짜는 2000-01-01 부터 오늘 |
| 합 | 사람별 준 돈과 받은 돈. 차액은 내지 않는다 |
| 봉투 | 한 해 경조사 금액. 남은 금액은 음수 가능. 해는 2000~내년 |

### 2. 리볼빙 추정

| 항목 | 동작 |
|---|---|
| 입력 범위 | 잔액 1원~1억, 약정결제비율 10~100 정수, 연 수수료율 0 초과 20 이하, 명세서 달은 이번 달부터 6개월 전까지 |
| 추정 | 다음 달부터 6개월. 청구는 잔액에 비율을 곱한 값(원 미만 버림)과 수수료의 합 |
| 수수료 | 잔액 × 연율 × 넘어가 있던 일수 ÷ 365(윤년 366), 원 미만 버림 |
| 끝 | 1원도 줄지 않으면 남은 잔액 전부를 청구한다 |
| 월 화면 | 지출 합에 더하지 않는다. 6개월이 지나면 `stale` 로 표시한다 |
| 근사 | 결제일을 몰라 달 단위로 계산한다. 실제 청구는 카드사 명세서가 기준이다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10(리볼빙), FR-14. FR-11(공제 계기판)과 FR-17(영수증 인식)은 만들지 않음
- **2026-11-05**: 구현. 감독 당국 안내와 대조
