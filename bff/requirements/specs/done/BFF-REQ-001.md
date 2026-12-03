---
id: BFF-REQ-001
title: Investment Coach BFF > AI Coach 화면 API 정의 · 연동
priority: high
labels: [API 정의, API 연동, 계약 정의, 기능 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

AI Coach 화면 계약(`/api/app/ai-coach`)의 preview · detail · profile · feedback을 정의한다.

서버 판단 점수 `score`는 decision card에 그대로 전달한다. 주문 실행 · 주문 ID · 거래소 deep link · 자동매매 필드는 없다. 상세 · 해설 계약의 현재 기준은 `BFF-REQ-023` · `BFF-REQ-024`다.

## API Specs

### 미리보기

```
GET /api/app/ai-coach/preview?symbol=
```

| 필드 | 설명 |
|---|---|
| `symbol` · `headline` · `badge` | 판단이 없으면 `null` |
| `decisions.scalp` · `decisions.longTerm` | `mode` · `label` · `action` · `riskLevel` · `timeframe` · `headline` · `reasons` · `risks` · `score` |
| `reasons` · `risks` · `missingData` · `dataFreshness` | 서버 값 |

### 상세

```
GET /api/app/ai-coach/detail?symbol=&mode=
```

- 응답은 `SymbolCoachViewModel`(`modes`). `symbol` 기본 `BTC`, `mode`가 없으면 서버가 정한다.

### 프로필 · 피드백

| 경로 | 응답 |
|---|---|
| `GET /api/app/ai-coach/profile` · `PATCH` | `riskTolerance` · `maxSingleAssetWeight` · `rebalanceBand` · `panicSellWindowHours` · `defaultMode` · `notificationLevel` · `hidePurchasePrice` · `supportedModes`(GET) |
| `POST /api/app/ai-coach/feedback` | `{ id, symbol, recordedAt, status: "recorded" }` |

## API Integration

### 1. 요청 조건

- 모든 경로가 `authMiddleware` 뒤. 토큰을 서버에 전달한다.

### 2. 서버 호출

| BFF | 서버 |
|---|---|
| preview | `/ai-coach?symbol=&preview=true` |
| detail | `/ai-coach?symbol=&mode=` + `/market-intelligence/:symbol/news?limit=3` 병렬 |

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 투자유의 | preview 판단 · headline을 비운다 |
| 뉴스 실패 | 판단은 응답, `degradedFields: ['news']` |
| 판단 실패 | 마지막 성공값 + `staleSince`, 없으면 오류 |
| 계약 위반 | 502 `coach_unavailable` |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
  - 이전: decision card 에 `confidence` 포함(D3 로 제거), `POST /api/app/ai-coach/explain` public prototype(auth · rate-limit TODO), detail 은 `decisionCards[]`
  - 이전 구현 위치: `bff/src/rest/routes/ai-coach.routes.ts`, `bff/src/rest/controllers/ai-coach.controller.ts`, `bff/src/services/app-ai-coach.service.ts`
- **2026-10-29**: 전수 조사 — `BFF-REQ-023` · `024` 로 대체. explain 은 인증 뒤
