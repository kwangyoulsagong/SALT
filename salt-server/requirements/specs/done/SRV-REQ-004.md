---
id: SRV-REQ-004
title: Investment Coach Server > 익절/손절 플랜
priority: medium
labels: [기능 정의, API 연동, API 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

보유한 코인마다 손실을 제한할 가격, 첫 익절을 검토할 가격, 추세를 지켜볼 가격을 알려주는 API를 정의한다.

이 가격은 다시 살펴볼 지점이지 목표가가 아니다. 주문은 실행하지 않는다.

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

- 로그인한 사용자의 코인 보유만 읽는다.
- 수익률과 평균 매수가로 상태를 정한다. 최근 가격 변동 폭을 알면 그 폭을 기준으로, 모르면 정해진 비율로 가격을 계산한다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 보유 없음 | `status: empty` |
| 변동성 없음 · 조회 실패 | `basis: fixed` |

### 3. 검증

- 아무것도 주문하지 않는다.

## Changelog

- 구현: `assetType: crypto`, 변동성은 σ 배수
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
  - 이전 구현 위치: `salt-server/src/modules/profit-plan/**`
- **2026-10-29**: 전수 조사 — 구현 위치는 `src/modules/profit-plan/**` 가 아니라 `src/coach/application/ListProfitPlans.ts`(DDD 이관)
