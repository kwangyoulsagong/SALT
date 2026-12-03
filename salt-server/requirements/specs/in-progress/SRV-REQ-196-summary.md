---
id: SRV-REQ-196
split_from: SRV-REQ-045
feature: F012
area: server
kind: API
title: 저축 > 요약, 홈 카드, 목표 시계 API
priority: high
labels: [API 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
---

## Summary

저축 목록 요약, 홈 카드, 목표 시계 조회 API 를 정의한다.

합계는 서버가 더하고 화면은 더하지 않는다. 목표 시계는 지출 금액만큼 덜 모으면 가장 가까운 목표가 며칠 늦어지는지를 알려 준다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 목표만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### GET /api/savings/overview

| 필드 | 설명 |
|---|---|
| `month` | 이번 달(KST) |
| `totalGoals`, `activeGoals` | 목표 수 |
| `totalSaved` | 다 찬 목표를 포함한 모은 돈 합. 목표가 없으면 `null` |
| `monthDeposited` | 이번 달 넣은 돈 합. 없으면 0 |
| `nearestReach` | `{ goalId, title, template, projection }`. 진행 중 목표 중 가장 이른 도달 |

- 가장 이른 도달은 구간의 이른 끝, 없으면 계획 달로 비교하고 같으면 먼저 만든 목표다.

### GET /api/savings/home-card

| 필드 | 설명 |
|---|---|
| `totalGoals`, `activeGoals` | 목표 수 |
| `totalSaved` | 목표가 없으면 `null` |
| `nearest` | 진척이 가장 큰 진행 중 목표 `{ goalId, title, template, progressPercent, milestone }` |

### GET /api/savings/goal-clock?amount=

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `amount` | O | 0 초과 10억 이하 |

```json
{ "goalId": "…", "title": "여행", "template": "travel", "delayDays": 12, "reason": null }
```

- 목표나 계획이 없으면 `delayDays` 는 `null` 이고 `reason` 이 이유다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `CLOCK_AMOUNT_INVALID` | 금액이 0 이하이거나 10억 초과 |

---

## API Integration

### 1. 처리

| 항목 | 동작 |
|---|---|
| 지연 일수 | 금액 × 30.4375 ÷ 월 적립, 마지막에 한 번 반올림. 월 적립은 계획 또는 기한 기준으로 다시 계산한 값 |
| 쓰는 곳 | 가계부 저장 때 BFF 가 목표 시계를 부른다. 홈 카드 숫자는 BFF 가 표시 형식을 만든다 |
| 쿼리 | `overview` 2회 |
| 예측 읽기 | 홈 카드와 목표 시계는 예측을 읽지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-15, FR-17, FR-20
- **2026-11-19**: 목록 요약 조회 추가
- **2026-11-04**: 목표 시계 추가(금액 상한 10억). 홈 카드 추가
