---
id: SRV-REQ-194
split_from: SRV-REQ-045
feature: F012
area: server
kind: API
title: 저축 > 목표 저울 API
priority: high
labels: [API 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
---

## Summary

여러 목표의 월 적립을 바꿔 보고 확정하는 API 를 정의한다.

바꿔 보기는 저장하지 않고 목표마다 도달 구간의 전후를 보여 준다. 확정하면 월 계획을 저장하고 구간을 다시 발행한다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 목표만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### POST /api/savings/simulate, PUT /api/savings/goals/plans

두 경로의 요청 모양은 같다.

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `changes` | O | `[{ goalId, monthly }]`, 1~20개 |

`simulate` 응답:

| 필드 | 설명 |
|---|---|
| `totalMonthlyBefore`, `totalMonthlyAfter` | 월 적립 합, 원 단위 올림 |
| `rows[].goalId`, `title`, `template` | 진행 중 목표. 바꾸지 않은 목표도 포함 |
| `rows[].monthlyBefore`, `monthlyAfter` | 전후 월 적립 |
| `rows[].before`, `after` | `{ method, earlyMonth, lateMonth, planMonth, reason }` |
| `rows[].planShiftMonths` | 계획 도달 달 이동. 늦어지면 양수 |
| `rows[].deadlineMonth`, `afterMeetsDeadline` | 기한이 있는 목표만 |

`PUT` 응답은 목표 목록 전체다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `PLAN_CHANGES_EMPTY` | 확정인데 변경이 없음 |
| 400 `SIMULATE_TOO_MANY` | 20개 초과 |
| 400 `SIMULATE_DUPLICATE_GOAL` | 같은 목표 두 번 |
| 400 `GOAL_MONTHLY_INVALID` | 월 적립이 0 이하 |
| 400 `GOAL_NOT_ACTIVE` | 진행 중이 아닌 목표를 확정 |
| 404 `GOAL_NOT_FOUND` | 없거나 진행 중이 아닌 목표를 바꿔 봄 |

---

## API Integration

### 1. 처리

| 항목 | 동작 |
|---|---|
| 바꿔 보기 | 저장하지 않는다. 쿼리 3회, 300ms 목표 |
| 확정 | 목표 행을 id 순서로 잠그고 바뀐 목표마다 구간을 다시 발행한다 |
| 기한 목표 | 계획이 기한을 못 맞춰도 막지 않고 사실로 알려 준다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-7
- **2026-11-03**: 저울 구현
