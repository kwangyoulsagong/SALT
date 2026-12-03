---
id: SRV-REQ-202
split_from: SRV-REQ-046
feature: F013
area: server
kind: API
title: 가계부 > 감정 태그와 노동시간 환산 API
priority: high
labels: [API 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

지출에 감정을 붙이는 API 와 지출을 근무 시간으로 바꿔 보는 설정 API 를 정의한다.

두 값은 민감 정보라 로그와 이벤트에 남기지 않는다. 평균이나 점수는 내지 않고 분포만 보여 준다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 기록만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### PUT /api/household/expenses/{id}/feeling

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `emotion` | O | `stress`, `reward`, `boredom` |
| `feltNow` | X | 산 직후 만족 1~5 |

응답 `{ emotion, feltNow, feltNext, nextDecided, taggedOn }`.

### DELETE /api/household/expenses/{id}/feeling

태그를 지운다.

### POST /api/household/expenses/{id}/feeling/next

`{ felt? }` 1~5 또는 비우면 넘김.

### GET, PUT /api/household/settings/work-hours

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `on` | O | 켜기 |
| `basis` | 조건 | `hourly` 또는 `monthly` |
| `amount` | 조건 | 시급 또는 월급(원) |
| `monthlyHours` | X | 월급일 때, 기본 209 |

응답 `{ on, basis, amount, monthlyHours, defaultMonthlyHours, hourly }`. `hourly` 는 내림이다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `FEELING_EMOTION_UNKNOWN`, `FEELING_NEXT_TOO_EARLY` | 감정 값, 당일 답 |
| 400 `WAGE_*`, `MONTHLY_HOURS_INVALID` | 설정 값 |
| 404 `EXPENSE_NOT_FOUND`, `FEELING_NOT_FOUND` | 없거나 남의 것 |
| 409 `FEELING_ALREADY_DECIDED` | 다음 날 답을 이미 정함 |

---

## API Integration

### 1. 동작

| 항목 | 동작 |
|---|---|
| 다음 날 묻기 | 태그를 단 다음 날부터 7일 안에 한 번 |
| 거울 | 그 달 태그별 1~5점 건수 |
| 근무 분 | 켰을 때만 지출과 합에 붙인다. 분 반올림은 한 번 |
| 끄기 | 적은 급여는 남겨 둘 수 있다. 다른 화면은 끈 값을 쓰지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-13, FR-15
- **2026-11-04**: 구현. 시급은 사용자가 직접 입력
