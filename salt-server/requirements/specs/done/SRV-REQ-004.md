---
id: SRV-REQ-004
title: Investment Coach Server > 익절/손절 플랜
priority: medium
labels: [기능 정의, API 연동, API 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

보유 코인마다 손실 제한 · 1차 익절 · 추세 유지 단계를 주는 `/api/profit-plan` 계약을 정의한다.

가격 단계는 검토 지점이지 목표가가 아니다. 주문은 실행하지 않는다.

## API Specs

### 익절 · 손절 계획 목록

```
GET /api/profit-plan
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | X | 그 보유 종목만 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `status` | `active` \| `empty` |
| `plans[].status` | `take_profit_review` · `stop_loss_review` · `raise_stop_review` · `hold_plan` |
| `plans[].symbol` · `currentPrice` · `averageBuyPrice` · `totalQuantity` · `currentValue` · `unrealizedProfit` · `unrealizedProfitRate` | 보유 |
| `plans[].stages[]` | 손실 제한 · 1차 익절 검토 · 추세 유지 구간. `price` · `action` · `ratio` · `gapFromCurrent` |
| `plans[].basis` | `volatility` \| `fixed` |
| `plans[].warnings` · `generatedAt` | 안내 · 생성 시각 |

## API Integration

### 1. 요청 조건

- `authMiddleware` 뒤. 보유는 `userId` + `assetType: crypto`로 읽는다.
- 상태는 보유 수익률과 평균 매수가로 가른다. 실현 변동성이 있으면 σ 배수, 없으면 고정 비율을 쓴다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 보유 없음 | `status: empty` |
| 변동성 없음 · 조회 실패 | `basis: fixed` |

### 3. 검증

- 주문 실행 side effect가 없다.

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
  - 이전 구현 위치: `salt-server/src/modules/profit-plan/**`
- **2026-10-29**: 전수 조사 — 구현 위치는 `src/modules/profit-plan/**` 가 아니라 `src/coach/application/ListProfitPlans.ts`(DDD 이관)
