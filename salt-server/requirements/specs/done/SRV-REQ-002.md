---
id: SRV-REQ-002
title: Investment Coach Server > 외부 주문 전 체크
priority: high
labels: [기능 정의, API 연동, API 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

다른 앱에서 주문하기 전에 위험을 계산해 보는 API를 정의한다.

SALT는 주문을 실행하지 않는다. 보유 내역과 사용자가 정한 한도로 손익비, 최대 손실, 비중, 시세가 얼마나 최신인지를 계산해 돌려준다.

## API Specs

### 주문 전 계산

```
POST /api/trade-preflight
```

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 1~20자 |
| `entryPrice` | number > 0 | O | 진입가 |
| `amount` | number > 0 | O | 진입 금액 |
| `stopPrice` | number > 0 | X | 손절가. 있으면 `stopLossRate`보다 우선 |
| `stopLossRate` | number −0.5 이상 0 미만 | X | 손절 비율. 서버가 가격으로 환산 |
| `takeProfitPrices` | number[] | X | 최대 5개. 기본 `[]` |
| `mode` | `scalp` \| `long_term` | X | 기본 `scalp` |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `symbol` · `assetType` · `mode` | 대상. 자산군은 시세가 정한다(모르면 코인) |
| `orderExecution` | 항상 `false` |
| `calculation` | `riskRewardRatio` · `maxLossAmount` · `maxLossRate` · `maxLossOfTotalRate` · `targetGainAmount` · `targetGainRate` · `projectedWeight` · `maxSingleAssetWeight`와 입력값 |
| `portfolioImpact` | `totalValue` · `existingSymbolValue` · `projectedTotalValue` · `projectedSymbolValue` · `projectedWeight` |
| `checklist` | 손절 기준 · 손익비(1.5 이상) · 집중도 |
| `warnings` | `missing_stop_price` · `weak_risk_reward` · `concentration_risk` · `stale_price` |
| `dataFreshness` | `priceUpdatedAt` · `stale`(10분 초과) |

## API Integration

### 1. 요청 조건

- 로그인한 사용자의 보유 내역, 설정, 시세를 읽는다.
- 요청 값의 형식을 검사한다.
- 비중은 같은 종류의 자산끼리 계산한다. 한도를 정한 적이 없으면 0.6이다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 손절 기준 없음 | 최대 손실 `null` + 경고(`scalp`는 danger) |
| 손익비 < 1.5 | 경고 |
| 비중 한도 초과 | 경고 |
| 시세가 오래됨 | 경고 |

### 3. 검증

- 계산만 하고 아무것도 주문하지 않는다.
- 계산 코드는 웹 요청과 분리돼 있다.

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
  - 이전 구현 위치: `salt-server/src/modules/trade-preflight/**`
- **2026-10-29**: 전수 조사 — 구현 위치는 `src/modules/trade-preflight/**` 가 아니라 `src/coach/application/CheckTradePreflight.ts`(DDD 이관)
