---
id: BFF-REQ-047
feature: F012
area: bff
kind: API
title: "저축 > 목표 조회 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 저축]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-045-F012-SAVINGS.md
---

## Summary

저축 목표 목록, 목록 요약, 목표 상세를 읽는 API를 정의한다.

목표마다 모은 금액, 진척 막대, 이정표, 장면 단계, 도장 수, 도달 예상 구간(`2027-03`~`2027-06` 같은)과 적중 이력을 보여 준다.

---

## API Specs

### GET /api/app/savings/goals

- 목표 목록을 읽는다.

**Response — 200**

```json
[{ "id": "…", "title": "일본 여행", "template": "trip", "saved": 450000, "targetAmount": 1000000, "progressRatio": 0.45, "scene": { "kind": "trip", "step": 2, "steps": 5 }, "stampCount": 4, "unitLine": null, "degraded": false }]
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `saved` · `remaining` · `targetAmount` | number | 원 |
| `progressPercent` · `progressRatio` | number | 진척. 비율은 0~1 |
| `frame` | `saved` \| `remaining` | 진척 50% 기준 |
| `monthlyPlan` · `targetDate` · `annualRate` | number·string \| null | 계획 |
| `milestone` | object | `month`, `deposited`, `plan`, `difference`, `state`(`no_plan` \| `under_plan` \| `plan_met` \| `reached`) |
| `projection` | object | `method`(`empirical_quantile` \| `plan_only`), `earlyMonth`, `lateMonth`, `planMonth`, `reason`, `monthsOfHistory`, `track`, `trackReason` |
| `scene` | object | `kind`(`trip` · `car` · `umbrella` · `house` · `jar`), `step`, `steps` |
| `postcard` · `unitLine` | object \| null | 다 찬 목표 엽서, 단위 환산 한 줄 |
| `planMeetsDeadline` | boolean \| null | 기한 안에 닿는지 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

### GET /api/app/savings/overview

- 목록 위 요약을 읽는다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `month` | string | `2026-11` |
| `totalGoals` · `activeGoals` · `monthDeposited` | number | 개수와 이번 달 넣은 돈 |
| `totalSaved` | number \| null | 모은 돈 |
| `nearestReach` | object \| null | 도달이 가장 이른 목표의 구간 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

### GET /api/app/savings/goals/:id

- 목표 상세를 읽는다.

**Path Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | string | 예 | 목표 id |

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `goal` | object | 목록 항목과 같은 모양 |
| `plan` | object | 계산 결과(`state` `ok` \| `reached` \| `deadline_too_close` \| `not_reachable`) |
| `deposits[]` | array | `amount`, `depositedOn`, `note`, `source` |
| `missedMonths` | object | `observedMonths`, `skippedMonths`, `shiftMonths`, `reason` |
| `units[]` · `unitLimit` | array · number | 실물 단위와 상한 |
| `todayMoney` | object | `worthToday`, `changePercent`, `source`(`ecos_cpi`) |
| `degraded` · `degradedReasons` | boolean · string[] | 계산이 불완전함 |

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
| 저축 화면 | 목록, 요약, 상세 |

### 6. 검증

- 서버 값을 바꾸지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · FR-2 · FR-7 · FR-8 이 파일 · FR-3 BFF-REQ-047-02 · FR-4 · FR-5 BFF-REQ-047-03 · FR-6 은 미구현(Changelog)
- **2026-11-20**: 홈 미리보기용 대기 시간 인자 추가
- **2026-11-19**: 목록 요약 `overview` 추가
- **2026-11-18**: `projection.track`과 `todayMoney`
- **2026-11-03**: 구현, `/api/goals` 410 전환(FR-7), `degraded`, 저울과 단위 환산
- **2026-10-30**: 신규. 관련: `SRV-REQ-045` · `BFF-REQ-046` · `FE-REQ-060`
