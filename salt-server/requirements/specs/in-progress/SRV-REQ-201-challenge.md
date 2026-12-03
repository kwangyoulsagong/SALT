---
id: SRV-REQ-201
split_from: SRV-REQ-046
feature: F013
area: server
kind: API
title: 가계부 > 챌린지와 무지출 API
priority: high
labels: [API 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

절약 챌린지, 아낀 돈, 안 쓴 날 표시 API 를 정의한다.

챌린지에는 실패 상태나 연속 일수가 없다. 아낀 돈을 저축 목표에 보태는 일은 BFF 가 가계부와 저축을 차례로 부른다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 기록만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### GET /api/household/challenges

| 필드 | 설명 |
|---|---|
| `items` | 진행과 예정 먼저, 끝난 것 뒤. 최근 30개 |
| `items[].phase` | `upcoming`, `running`, `ended` |
| `items[].days`, `todayMarkable` | 표시한 날과 오늘 표시 가능 여부 |
| `items[].savedTotal`, `contributedTotal`, `savings` | 아낀 돈 |
| `presets`, `limit`, `openCount`, `canStart` | 고르기 예시 키와 진행, 예정 5개 상한 |
| `periodDaysMax`, `today`, `startMax` | 입력할 수 있는 범위 |

### POST /api/household/challenges

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `title` | O | 1~40자 |
| `startsOn` | X | 비우면 오늘. 30일 뒤까지 |
| `endsOn` | O | 기간 최대 92일 |

### 챌린지와 아낀 돈 경로

| 경로 | 동작 |
|---|---|
| `POST /challenges/{id}/end` | 그만두기. 다시 불러도 같다 |
| `PUT`, `DELETE /challenges/{id}/days/{date}` | 한 날 표시와 지우기 |
| `POST /challenges/{id}/savings` | `{ amount, savedOn?, note? }` 아낀 돈 적기 |
| `DELETE /challenge-savings/{id}` | 지우기. 목표에 보탠 것은 못 지운다 |
| `GET /challenge-savings/{id}` | 보태기 전에 읽는 한 줄 `{ id, challengeId, amount, savedOn, goalId }` |
| `PUT /challenge-savings/{id}/contribution` | `{ goalId }` 보탰다고 표시 |

모든 경로 앞에 `/api/household` 가 붙는다.

### PUT, DELETE /api/household/no-spend/{date}

오늘이나 지난날을 안 쓴 날로 표시하거나 지운다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `CHALLENGE_TITLE_*`, `CHALLENGE_PERIOD_*`, `CHALLENGE_START_*`, `CHALLENGE_DATE_*`, `CHALLENGE_SAVING_*` | 입력 범위 |
| 400 `STICKER_DATE_FUTURE`, `STICKER_DATE_TOO_OLD`, `STICKER_DAY_HAS_EXPENSE` | 안 쓴 날 표시 |
| 404 `CHALLENGE_NOT_FOUND`, `CHALLENGE_SAVING_NOT_FOUND` | 없거나 남의 것 |
| 409 `CHALLENGE_LIMIT_REACHED` | 진행과 예정 5개 |
| 409 `CHALLENGE_SAVING_CONTRIBUTED` | 보탠 아낀 돈을 지우거나 다른 목표에 보탬 |

---

## API Integration

### 1. 표시 규칙

| 항목 | 동작 |
|---|---|
| 아낀 돈 | 원 단위, 1천만 원까지, 메모 100자, 챌린지 기간 안 |
| 목표에 보태기 | BFF 가 한 줄을 읽고 저축 적립(`SRV-REQ-045`)을 부른 뒤 보탰다고 표시한다. 가계부와 저축은 서로 부르지 않는다 |
| 안 쓴 날 | 다시 표시해도 같다. 표시 뒤 지출이 생기면 감춘다 |
| 달력 | 날짜별 상태 `future`, `spent`, `no_spend`, `blank` 와 챌린지 스티커를 따로 준다. 개수만 센다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-16, FR-19
- **2026-11-04**: 안 쓴 날과 챌린지 구현
