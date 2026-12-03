---
id: SRV-REQ-203
split_from: SRV-REQ-046
feature: F013
area: server
kind: API
title: 가계부 > 이야기 카드 API
priority: high
labels: [API 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

달이나 해를 사실 몇 줄로 돌아보는 이야기 카드 API 를 정의한다.

값이 없는 줄은 빠지고 평가나 순위는 없다. 저장하지 않고 요청 때 계산한다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 기록만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### GET /api/household/story/{period}

`period` 는 `YYYY-MM` 또는 `YYYY`.

| 필드 | 설명 |
|---|---|
| `period`, `scope` | 기간, `month` 또는 `year` |
| `ready`, `readyOn` | 아직이면 볼 수 있는 첫날과 빈 줄 |
| `lines[]` | `{ kind, amount, count, days, approx, category, sharePercent, month }` |
| `categories` | 내 분류 이름 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `STORY_PERIOD_INVALID` | 형식 오류 |
| 400 `STORY_PERIOD_FUTURE` | 오지 않은 기간 |

---

## API Integration

### 1. 동작

| 항목 | 동작 |
|---|---|
| 줄 | 쓴 돈, 가장 많이 쓴 분류의 몫, 가장 많이 쓴 달, 안 쓴 날, 챌린지 한 날, 아낀 돈, 기분 남긴 수 |
| 볼 수 있는 날 | 지난 기간은 바로, 이번 기간은 마지막 3일부터 |
| 금액 | 그대로 준다. 가리기는 화면이 한다 |
| 쿼리 | 6회 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20
- **2026-11-05**: 구현
