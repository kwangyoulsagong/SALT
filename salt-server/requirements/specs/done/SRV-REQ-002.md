---
id: SRV-REQ-002
title: Investment Coach Server > 외부 주문 전 체크
priority: high
labels: [기능 정의, API 연동, API 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

외부 앱에서 주문하기 전에 리스크를 계산하는 `/api/trade-preflight` 계약을 정의한다.

SALT는 주문을 실행하지 않는다. 사용자 보유와 프로필 한도로 손익비 · 손실 · 비중 · 데이터 최신성을 계산해 돌려준다.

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

- 인증 사용자 `userId`로 보유 · 프로필 · 시세를 읽는다.
- body는 Zod로 검증한다.
- 비중 분모는 같은 자산군 보유다. 프로필 한도가 없으면 0.6이다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 손절 기준 없음 | 최대 손실 `null` + 경고(`scalp`는 danger) |
| 손익비 < 1.5 | 경고 |
| 비중 한도 초과 | 경고 |
| 시세가 오래됨 | 경고 |

### 3. 검증

- 주문 실행 side effect가 없다.
- 계산은 Express request/response에 의존하지 않는다.

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
  - 이전 구현 위치: `salt-server/src/modules/trade-preflight/**`
- **2026-10-29**: 전수 조사 — 구현 위치는 `src/modules/trade-preflight/**` 가 아니라 `src/coach/application/CheckTradePreflight.ts`(DDD 이관)
