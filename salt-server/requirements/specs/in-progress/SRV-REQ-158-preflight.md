---
id: SRV-REQ-158
split_from: SRV-REQ-025
feature: F004
area: srv
kind: API
title: 코치 > 주문 전 계산 API
priority: critical
labels: [API 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

주문 전에 손실과 비중을 계산해 보여 주는 API 를 정의한다.

계산 표시 전용이다. 막거나 주문하지 않고, 목표가를 서버가 만들지 않는다.

---

## API Specs

모든 경로는 로그인이 필요하고 응답은 `{ success, message, data }` 형식이다.

### POST /api/trade-preflight

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `symbol` | O | 종목 |
| `entryPrice`, `amount` | O | 진입가와 금액, 0 초과 |
| `stopPrice` | X | 손절가. 있으면 `stopLossRate` 보다 우선 |
| `stopLossRate` | X | −0.5 이상 0 미만 |
| `takeProfitPrices` | X | 5개까지 |
| `mode` | X | 단타(기본) 등 |

| 필드 | 설명 |
|---|---|
| `symbol`, `assetType`, `mode` | 대상. `crypto`, `kr_stock` |
| `orderExecution` | 늘 `false` |
| `calculation` | `entryPrice`, `stopPrice`, `stopLossRate`, `takeProfitPrices`, `amount`, `riskRewardRatio`, `maxLossAmount`, `maxLossRate`, `maxLossOfTotalRate`, `targetGainAmount`, `targetGainRate`, `projectedWeight`, `maxSingleAssetWeight` |
| `portfolioImpact` | `totalValue`, `existingSymbolValue`, `projectedTotalValue`, `projectedSymbolValue`, `projectedWeight` |
| `checklist` | 확인 항목 |

---

## API Integration

### 1. 계산

| 항목 | 동작 |
|---|---|
| 손절 비율 | 서버가 가격으로 바꿔 `stopPrice` 로 준다 |
| 목표 손익 | 첫 목표가 기준 `amount × (목표가 − 진입가) ÷ 진입가`. 원 정수, 부호 그대로, 수수료 제외. 목표가가 없으면 `null` |
| 자산군 | 시세로 정하고 모르면 코인. 비중은 같은 자산군 보유만으로 계산한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-14, FR-19, FR-52, FR-65, FR-66
- **2026-10-29**: 목표 손익과 자산군 추가
- **2026-09-22**: 손절 비율과 총자산 대비 최대 손실 추가
