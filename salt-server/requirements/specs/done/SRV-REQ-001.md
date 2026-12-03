---
id: SRV-REQ-001
title: "코치 > 판단 조회와 추천 생성 API 정의"
priority: high
labels: [API 정의, API 연동, 코치]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

AI 코치의 판단 조회 API와 추천 생성 API를 정의한다.

종목을 넘기면 그 종목의 점수와 판단을, 넘기지 않으면 저장해 둔 최신 추천을 준다. 생성은 접수만 하고 202 를 준다. 주문은 만들지 않는다.

---

## API Specs

### GET /api/ai-coach

- `symbol`, `mode`, `preview` 중 하나라도 있으면 그 종목의 점수와 판단을 준다. 아무것도 없으면 저장한 최신 추천을 준다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | X | 1~20자. 종목 판단에서 없으면 `BTC` |
| `mode` | `scalp` \| `long_term` | X | 없으면 프로필의 기본 모드 |
| `preview` | string | X | `true` 일 때만 미리보기 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `modeDecision` | 고른 모드의 판단. `score` 를 담는다 |
| `dualDecision` | `scalp` 와 `longTerm` 판단 |
| `modes` | 모드별 보기와 `zone` |
| `riskGuard` | 한도 |
| `evidence` | 근거 |
| `missingData` | 빠진 데이터 |
| `dataFreshness` | 신선도 |
| `disclaimer` | 고지 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 값의 형식이 틀렸다 |
| 401 | 로그인하지 않았다 |

### POST /api/ai-coach/generate

- 추천 생성을 접수한다. 후보마다 점수를 매겨 순서를 정한다.
- 저장하는 내용에 `recommendation.score`, `candidates[].score`, `debug.topCandidateFactors[]` 를 담는다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | X | 1~20자 |
| `mode` | `scalp` \| `long_term` | X | 없으면 `long_term` |

#### Response — 202

```json
{ "success": true, "data": { "requestId": "…", "requestedAt": "2026-12-03T00:00:00.000Z" }, "message": "AI Coach Generation Accepted" }
```

#### Error

| 코드 | 경우 |
|---|---|
| 429 `COACH_REGENERATE_COOLDOWN` | 다시 만들기까지 기다려야 한다. 기본 300초. `Retry-After` 헤더와 `retryAfterSeconds` 를 함께 준다 |

---

## API Integration

### 1. 요청 조건

- 모두 로그인해야 쓸 수 있다.

### 2. 응답 → 화면 매핑

| 응답 | 쓰임 |
|---|---|
| `modeDecision.score` | 고른 모드의 점수 |
| `dualDecision` | 단타와 장기를 함께 보는 화면 |

### 3. 조회 동작

- 해설은 이 경로가 아니라 `GET /api/ai-coach/explanation` 과 `GET /api/ai-coach/explanation/history` 에서 받는다.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 저장한 추천이 없음 | `null` |

### 5. 검증

- 추천, 후보, 판단 응답 모두에서 점수를 확인할 수 있다.
- 주문 번호나 주문 상태를 만들지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 요구 번호 없음. 판단 조회와 생성은 이 파일, 프로필 SRV-REQ-001-02, 피드백 SRV-REQ-001-03
- **2026-10-29**: `SRV-REQ-025` 로 대체된 부분 정정. explain 은 인증과 요청 제한, 구현 위치 `src/coach`
- **2026-05-25**: 신규
