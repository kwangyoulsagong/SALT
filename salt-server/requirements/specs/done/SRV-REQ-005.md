---
id: SRV-REQ-005
title: Investment Coach Server > 신호 성과 추적
priority: medium
labels: [기능 정의, API 연동, API 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

추천이 과거에 얼마나 맞았는지 알려주는 API를 정의한다.

추천을 기록해 둔 표(`coach_recommendation_snapshots`)를 30일 뒤 채점한 결과를 쓴다(`SRV-REQ-024` FR-176). 표본이 20 미만이면 적중률을 채워 넣지 않는다.

## API Specs

### 신호 성적표

```
GET /api/signal-performance
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | X | 종목 |
| `signalKey` | string | X | `coach.<action>` 또는 `<action>` |
| `groupBy` | `signalType` | X | 있으면 판단 성적표(`/api/coach/scoreboard`와 같은 표) |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `status` | `active` \| `insufficient_data` |
| `signalType` · `sampleCount` | 그룹 · 표본 수 |
| `winRate` · `avgReturn` · `worstObservedReturn`(`SRV-REQ-025` FR-55) | 성적. 표본 0이면 `null` |
| `alwaysUpRate` · `excessWinRate` · `lowSample` · `horizonHours` · `claim` | 기준 · 초과분 |
| `samples[]` | `symbol` · `action` · `judgedAt` · `entryPrice` · `exitPrice` · `returnRate` · `outcome` |
| `generatedAt` | 생성 시각 |

## API Integration

### 1. 요청 조건

- 로그인한 사용자의 기록만 읽는다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 표본 20 미만 | `status: insufficient_data` |

### 3. 검증

- 샘플은 최대 20개다.

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
  - 이전: 최근 AI Coach insight 최대 100건(`type: ai_coach`, feedback insight 제외)의 생성 뒤 첫 가격과 최신 가격을 비교해 `returnRate` · `win`을 계산하고 `maxDrawdown`을 줬다
  - 이전 구현 위치: `salt-server/src/modules/signal-performance/**`
- **2026-10-29**: 전수 조사 — 대체. 성적은 최근 insight 100건이 아니라 원장 `coach_recommendation_snapshots` 채점(`SRV-REQ-024` FR-176), `maxDrawdown` → `worstObservedReturn`(`SRV-REQ-025` FR-55), `insufficient_data` = 표본 20 미만
