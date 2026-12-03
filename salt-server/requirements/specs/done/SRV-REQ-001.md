---
id: SRV-REQ-001
title: Investment Coach Server > AI Coach 점수 기반 판단
priority: high
labels: [기능 정의, API 연동, 계약 정의, API 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

AI Coach(`/api/ai-coach`)의 점수 기반 판단 · 프로필 · 피드백 · 생성 REST 계약을 정의한다.

점수는 서버가 계산해 BFF와 프론트로 보낸다. 주문 실행 객체 · 주문 상태 · 주문 ID는 만들지 않는다. 구현은 `salt-server/src/coach/**`이고, 인증 · 요청 제한 기준은 `SRV-REQ-025`다.

## API Specs

### 최신 추천 · 종목 코치

- `symbol` · `mode` · `preview` 중 하나라도 있으면 종목 코치(점수 · 판단), 없으면 저장된 최신 추천을 준다.

```
GET /api/ai-coach
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | X | 1~20자. 종목 코치에서 없으면 `BTC` |
| `mode` | `scalp` \| `long_term` | X | 없으면 프로필 기본 모드 |
| `preview` | `true` \| `false` | X | 미리보기 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `modeDecision` | 고른 모드의 판단. `score` 포함 |
| `dualDecision` | `scalp` · `longTerm` 판단 |
| `modes` | 모드별 보기 + `zone` |
| `riskGuard` · `evidence` · `missingData` · `dataFreshness` · `disclaimer` | 한도 · 근거 · 빠진 데이터 · 신선도 · 고지 |

### 추천 생성

- 생성을 접수한다. 후보마다 점수를 매겨 정렬하고, 저장 payload에 `recommendation.score` · `candidates[].score` · `debug.topCandidateFactors[]`를 담는다.

```
POST /api/ai-coach/generate
```

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | X | 1~20자 |
| `mode` | `scalp` \| `long_term` | X | 없으면 `long_term` |

#### Response — 202

`{ requestId, requestedAt }`

#### Error

| 코드 | 경우 |
|---|---|
| 429 `COACH_REGENERATE_COOLDOWN` | 재생성 대기 중. `Retry-After` · `retryAfterSeconds` |

### 프로필

```
GET   /api/ai-coach/profile
PATCH /api/ai-coach/profile
```

#### Request Body (PATCH, 모두 선택)

| 이름 | 타입 | 설명 |
|---|---|---|
| `riskTolerance` | `low` \| `medium` \| `high` | 투자 성향 |
| `maxSingleAssetWeight` | number 0.05~1 | 단일 자산 비중 한도 |
| `rebalanceBand` | number 0.01~0.5 | 리밸런싱 밴드 |
| `panicSellWindowHours` | int 1~168 | 패닉 매도 판정 창 |
| `defaultMode` | `scalp` \| `long_term` | 기본 모드 |
| `notificationLevel` | `low` \| `medium` \| `high` | 알림 수준 |
| `hidePurchasePrice` | boolean | 매수가 가리기 |

### 피드백

- `InvestmentInsight`로 기록만 한다. 주문은 실행하지 않는다.

```
POST /api/ai-coach/feedback
```

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 1~20자 |
| `mode` | `scalp` \| `long_term` | O | 모드 |
| `action` | `followed` \| `ignored` \| `saved` \| `dismissed` | O | 사용자 행동 |
| `insightId` | string | X | 대상 추천 |
| `outcome` | `unknown` \| `profit` \| `loss` \| `breakeven` | X | 기본 `unknown` |
| `note` | string | X | 500자 이하 |

#### Response — 201

저장한 인사이트. payload는 `kind: coach_feedback`이다.

## API Integration

### 1. 요청 조건

- 위 경로는 모두 `authMiddleware` 뒤에 있다.
- 요청은 Zod schema로 검증한다.
- 해설은 `GET /api/ai-coach/explanation` · `GET /api/ai-coach/explanation/history`를 쓴다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 저장 추천 없음 | `null` |
| 검증 실패 | Zod 오류 |

### 3. 검증

- 점수는 recommendation · candidates · decision 응답에서 추적할 수 있다.
- 주문 실행 객체 · 주문 상태 · 주문 ID를 만들지 않는다.

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
  - 이전: `POST /api/ai-coach/explain`은 인증 없는 prototype endpoint로 Gemini 해설을 만들고 auth · rate-limit TODO를 남겼다. 점수 계산은 `AICoachScoreEngine`
  - 이전 구현 위치: `salt-server/src/modules/investment-insight/ai-coach/**`, `salt-server/src/modules/investment-insight/ai-investment-coach.service.ts`
- **2026-10-29**: 전수 조사 — `SRV-REQ-025` 로 대체. explain 은 인증 + rate limit, 구현 위치는 `src/coach/**`(`modules/investment-insight/ai-coach` 없음)
