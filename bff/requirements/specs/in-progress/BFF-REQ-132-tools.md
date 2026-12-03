---
id: BFF-REQ-132
split_from: BFF-REQ-047
feature: F012
area: bff
kind: API
title: "저축 > 계획 미리 보기 · 도구 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 저축]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-045-savings-goal-api.md
---

## Summary

저울(목표별 월 계획 바꿔 보기), 템플릿, 계산기, 비상금 비교, 실물 단위 API를 정의한다.

예: 여행 월 계획을 늘리면 다른 목표 도달이 몇 달 늦어지는지 저장하지 않고 보여 준다.

---

## API Specs

### POST /api/app/savings/simulate

- 바꾼 계획의 영향을 미리 본다. 저장하지 않는다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `totalMonthlyBefore` · `totalMonthlyAfter` | number | 월 합계 |
| `rows[]` | array | `monthlyBefore/After`, `before/after`(예상), `planShiftMonths`(+면 늦어짐), `afterMeetsDeadline` |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

### PUT /api/app/savings/goals/plans

- 계획을 확정한다.

**Response — 200**

목록 전체.

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

### GET /api/app/savings/templates

- 템플릿과 기준선을 읽는다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `key` | string | 템플릿 |
| `baseline` | object \| null | `amount`, `source`, `year`, `verified` |
| `baselineReason` | string \| null | `unverified_source` |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

### POST /api/app/savings/calculate

- 저축 계산을 한다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `state` | string | `ok` \| `reached` \| `deadline_too_close` \| `not_reachable` |
| `monthly` · `months` · `reachMonth` · `expectedInterest` | — | 결과 |
| `assumptions` | object | `interestTaxRatePercent`, `interestOnSavedIncluded` |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

### POST /api/app/savings/goals/:id/emergency-compare

- 비상금 꺼내기와 대출을 비교한다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `withdraw` | object | 도달 달 변화와 `delayMonths` |
| `loan` | object \| null | `months`, `annualRate`, `firstPayment`, `restPayment`, `totalInterest` |
| `loanReason` | string \| null | `amount_too_small` |
| `assumptions` | string[] | 가정 키 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

### POST /api/app/savings/goals/:id/units

- 실물 단위를 더한다. 지우기는 `DELETE /goals/:id/units/:unitId`.

**Response — 201**

갱신된 상세.

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. 서버의 저축 서비스(`/savings`)로 보낸다. 읽기와 미리 보기는 2초, 저장은 5초이고 저장은 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

- 모든 값은 서버 그대로다. 문장 대신 문구 키(`reason` 등)만 넘긴다. 응답은 `success` 감싸기 없이 서버 `data`를 그대로 돌려준다.

### 3. 조회 동작

- 계산하지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 예상 구간이나 놓친 달 계산 실패 | `degraded: true`와 `degradedReasons`, 계획대로 갈 때의 값 |
| 서버 실패 | 상태 코드 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 저축 화면 | 저울과 계산 도구 |

### 6. 검증

- 서버 값을 바꾸지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4 · FR-5 이 파일
- **2026-11-03**: S1b 구현(FR-4)
