---
id: SRV-REQ-045
feature: F012
area: server
kind: API
title: 저축 > 목표 API
priority: high
labels: [API 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
---

## Summary

저축 목표의 템플릿, 목록, 만들기, 상세 API 를 정의한다.

모든 금액, 날짜, 도달 구간은 저축 서비스가 계산하고 화면은 표시만 한다. 서버는 문장 대신 상태 키를 내려 준다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 목표만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### GET /api/savings/templates

목표 템플릿 7종(`wedding`, `housing`, `first_car`, `travel`, `emergency`, `childbirth`, `other`).

```json
[{ "key": "wedding", "baseline": null, "baselineReason": "unverified_source" }]
```

- 기준선 금액은 원문 대조 전이라 내리지 않는다.

### GET /api/savings/goals

내 목표 목록. 항목마다 아래 모양이다.

| 필드 | 설명 |
|---|---|
| `id`, `title`, `template` | 목표 식별과 이름 |
| `status` | `active`, `completed`, `paused` |
| `targetAmount`, `saved`, `remaining` | 원 |
| `progressPercent` | 0.0~100.0, 소수 한 자리 내림 |
| `progressRatio` | 0~1, 소수 넷째 자리 내림 |
| `frame` | `saved` 또는 `remaining`. 진척 50% 기준 |
| `targetDate`, `monthlyPlan` | 기한과 월 계획. 월 계획은 원 단위 올림 |
| `includeInterest`, `annualRate` | 이자 포함 여부와 연 이율 |
| `depositCount`, `lastDepositedOn`, `createdAt`, `completedAt` | 적립과 시각 |
| `milestone` | `{ month, deposited, plan, difference, state }`. `state` 는 `no_plan`, `under_plan`, `plan_met`, `reached` |
| `projection` | 도달 구간. 아래 표 |
| `degraded`, `degradedReasons` | 구간 계산이 실패하면 `true`, 계획값만 남는다 |
| `scene` | `{ kind, step, steps }`. 목표 종류별 그림과 10단계 진행(내림) |
| `stampCount` | 1 + 직접 넣은 적립 수 |
| `postcard` | 다 찬 목표만 `{ startedOn, reachedOn, daysTaken, depositCount }` |
| `unitLine` | 첫 실물 단위 환산. 없으면 `null` |
| `planMeetsDeadline` | 지금 월 계획이 기한의 달 안에 닿는지. 기한이 없으면 `null` |

| `projection` 필드 | 설명 |
|---|---|
| `method` | `empirical_quantile` 또는 `plan_only` |
| `earlyMonth`, `lateMonth`, `planMonth` | 이른 끝, 늦은 끝, 계획 도달 달 |
| `reason` | 구간이 없거나 한쪽이 없는 이유 |
| `monthsOfHistory` | 구간에 쓴 개월 수 |
| `track`, `trackReason` | 적중 이력 `{ windowMonths, intervals, hits, people, nominalPercent }`. 없으면 `history_short` 또는 `unavailable`. 둘 중 하나는 늘 있다 |

### POST /api/savings/goals

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `title` | O | 1~100자 |
| `template` | O | 템플릿 키 |
| `targetAmount` | O | 0 초과 |
| `targetDate` | 조건 | 오늘보다 뒤의 달. `monthlyPlan` 과 둘 중 하나는 필요 |
| `monthlyPlan` | 조건 | 0 초과. 없으면 기한으로 계산해 저장 |
| `includeInterest` | X | 기본 `false` |
| `annualRate` | 조건 | 0~30. 이자를 포함하면 필요 |

201 로 상세를 준다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `GOAL_TEMPLATE_INVALID` | 모르는 템플릿 |
| 400 `GOAL_TITLE_INVALID` | 제목 길이 |
| 400 `GOAL_AMOUNT_INVALID` | 금액이 0 이하 |
| 400 `GOAL_PLAN_REQUIRED` | 기한과 월 계획이 모두 없음 |
| 400 `GOAL_MONTHLY_INVALID` | 월 계획이 0 이하 |
| 400 `GOAL_DEADLINE_TOO_CLOSE` | 기한이 이번 달이거나 지남 |
| 400 `GOAL_RATE_REQUIRED` | 이자 포함인데 이율 없음 |

### GET /api/savings/goals/{id}

| 필드 | 설명 |
|---|---|
| `goal` | 목록 항목과 같은 모양 |
| `degraded`, `degradedReasons` | 상세의 어느 항목이든 계산이 불완전하면 `true` |
| `plan` | 지금 기준 계획 계산(계산 API 응답과 같은 모양) |
| `deposits` | 최근 20건 |
| `missedMonths` | `{ observedMonths, skippedMonths, shiftMonths, reason }` |
| `units`, `unitLimit` | 실물 단위 전부와 상한 3 |
| `todayMoney` | 목표 금액의 지금 값어치 |

#### Error

| 코드 | 경우 |
|---|---|
| 404 `GOAL_NOT_FOUND` | 없거나 남의 목표 |

---

## API Integration

### 1. 도달 구간

| 항목 | 동작 |
|---|---|
| 다 찬 달 3개월 이상 | 월 적립의 10%, 90% 분위로 늦은 끝과 이른 끝을 낸다. 빈 달은 0 으로 세고 이번 달과 가져온 잔액은 뺀다 |
| 3개월 미만 | `plan_only` 와 이유 |
| 늦은 끝이 없음 | 하위 10% 값이 0 이면 `slow_side_open`, 아니면 `not_reachable` |
| 최대 기간 | 100년 |
| 발행 | 목표 만들기와 적립 때만 기록하고 `savings.ProjectionIssued` 를 낸다. 조회는 늘 지금 기준으로 다시 계산한다 |
| 실패 | 그 항목만 `degraded`. 계획대로면 닿는 달만 남기고 발행하지 않는다 |

### 2. 상세의 부가 정보

| 항목 | 동작 |
|---|---|
| 놓친 달 | 건너뛴 달 수와 계획 도달이 옮겨 간 달 수. 만든 달은 넣었을 때만 센다 |
| 오늘 돈 | 공식 물가지수로 만든 때와 지금을 비교한다. `worthToday`, `sameValue`, `changePercent`, `source`. 낼 수 없으면 `too_recent`, `no_new_index`, `unavailable` |
| 적중 이력 | 예측 채점 집계를 요청 때 읽는다. 6개월 안 판정이 10건 이상일 때만 숫자를 낸다 |
| 예측 읽기 실패 | 그 항목만 실패하고 적립 같은 쓰기는 계속된다 |

### 3. 쿼리와 이벤트

- 목록 쿼리는 3회를 목표로 한다.
- 만들기는 `savings.GoalCreated` 를 낸다.
- 옛 `/api/goals` 경로는 은퇴했고 BFF 가 410 을 준다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-2, FR-5, FR-6, FR-8, FR-9, FR-10, FR-11, FR-16, FR-18, FR-19
- **2026-11-18**: 적중 이력과 오늘 돈 추가
- **2026-11-03**: 첫 구현. 옛 goals 경로는 그림자 비교 대신 은퇴와 가져오기로 바꿈. 놓친 달은 일수 대신 달로 바꿈. 구간은 발행 기록이 아니라 조회 때 다시 계산
