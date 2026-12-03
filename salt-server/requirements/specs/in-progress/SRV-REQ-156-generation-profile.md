---
id: SRV-REQ-156
split_from: SRV-REQ-025
feature: F004
area: srv
kind: API
title: 코치 > 추천 생성과 프로필 API
priority: critical
labels: [API 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

추천 다시 만들기, 생성 상태, 코치 프로필, 반응 기록 API 를 정의한다.

생성은 요청만 받고 뒤에서 처리한다. 5분 안에 다시 요청하면 거절한다.

---

## API Specs

모든 경로는 로그인이 필요하고 응답은 `{ success, message, data }` 형식이다.

### POST /api/ai-coach/generate

본문 `mode`, `symbol`(모두 선택). 202 `{ requestId, requestedAt }`.

#### Error

| 코드 | 경우 |
|---|---|
| 429 `COACH_REGENERATE_COOLDOWN` | 쿨다운 중. `Retry-After` 헤더와 `retryAfterSeconds` |

### GET /api/coach/generation-status

| 필드 | 설명 |
|---|---|
| `lastGeneratedAt` | 마지막 성공 시각 |
| `lastRequest` | `{ requestedAt, source: worker\|manual, status: running\|succeeded\|failed }` |
| `inProgress` | 생성 중인지 |
| `cooldownSeconds`, `retryAfterSeconds` | 쿨다운 길이와 남은 시간 |

### GET, PATCH /api/ai-coach/profile

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `riskTolerance` | X | `low`, `medium`, `high` |
| `maxSingleAssetWeight` | X | 0.05~1 |
| `rebalanceBand` | X | 0.01~0.5 |
| `panicSellWindowHours` | X | 1~168 정수 |
| `defaultMode` | X | `scalp`, `long_term` |
| `notificationLevel` | X | `low`, `medium`, `high` |
| `hidePurchasePrice` | X | 매입가 숨김 |

### POST /api/ai-coach/feedback

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `insightId` | X | 대상 추천 |
| `symbol`, `mode` | O | 종목과 모드 |
| `action` | O | `followed`, `ignored`, `saved`, `dismissed` |
| `outcome` | X | `unknown`(기본), `profit`, `loss`, `breakeven` |
| `note` | X | 500자 |

201 로 저장한 값을 준다.

---

## API Integration

### 1. 생성

| 항목 | 동작 |
|---|---|
| 쿨다운 | 수동 요청 기준 300초(`COACH_REGENERATE_COOLDOWN_SECONDS`) |
| 생성 중 표시 | 10분이 지난 실행 중 기록은 생성 중으로 보지 않는다 |
| 저장 | `defaultMode`, `notificationLevel` 은 실제로 저장한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10, FR-13
- **2026-09-23**: 호환이 깨지는 변경. 생성을 200 에서 202 비동기로 바꾸고 쿨다운과 상태 조회 추가. 프로필 저장 구현
