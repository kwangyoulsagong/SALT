---
id: SRV-REQ-198
split_from: SRV-REQ-046
feature: F013
area: server
kind: API
title: 가계부 > 반복 템플릿 API
priority: high
labels: [API 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

매달 반복되는 지출 템플릿과 예정 행 API 를 정의한다.

템플릿마다 달에 하나의 예정 행이 생긴다. 확인이 필요 없는 템플릿은 예정일에 자동으로 지출이 된다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 기록만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### GET /api/household/templates

`{ templates, limit }`. 템플릿은 `id, name, amount, category, paymentMethod, dayOfMonth, confirmRequired, startsMonth, thisMonth` 이고 상한은 30개다.

### POST /api/household/templates, PUT /api/household/templates/{id}

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `name` | O | 이름 |
| `amount` | O | 원 |
| `category` | O | 분류 키 |
| `paymentMethod` | X | 기본 `card` |
| `dayOfMonth` | O | 1~31 |
| `confirmRequired` | X | 기본 `true` |

### DELETE /api/household/templates/{id}

확인한 달은 남기고 아직 예정인 행은 지운다.

### POST /api/household/occurrences/{id}/confirm

본문 `{ amount? }` 로 금액을 고쳐 확인할 수 있다. 응답은 `{ occurrenceId, record }`.

### POST /api/household/occurrences/{id}/skip

이번 달은 나가지 않는다고 표시한다. 착지 예정에서 빠진다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `TEMPLATE_*` | 이름, 금액, 날짜, 분류, 결제수단, 개수 상한 |
| 404 `TEMPLATE_NOT_FOUND`, `OCCURRENCE_NOT_FOUND` | 없거나 남의 것 |
| 409 `OCCURRENCE_ALREADY_DECIDED` | 이미 확인했거나 건너뜀 |

---

## API Integration

### 1. 예정 만들기

| 항목 | 동작 |
|---|---|
| 짧은 달 | 날짜가 없으면 말일 |
| 워커 | 매시 5분. 잠금을 걸고 한 문장으로 넣어 놓친 회차를 다음 시간이 메운다 |
| 만들거나 고칠 때 | 이번 달 예정일이 오늘 이후면 예정 행을 만든다. 아직 예정인 행은 새 값으로 바꾼다 |
| 예정 단계 | `ask`, `upcoming`, `confirmed`, `skipped` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5
- **2026-11-04**: 구현. 일 1회 워커를 매시 워커로 바꿈
