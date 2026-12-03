---
id: SRV-REQ-002
title: "코치 > 외부 주문 전 계산 API 정의"
priority: high
labels: [API 정의, API 연동, 코치]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

다른 앱에서 주문하기 전에 위험을 계산해 보는 API를 정의한다.

진입가와 금액, 손절 기준을 보내면 손익비, 최대 손실, 사고 난 뒤 비중, 시세가 얼마나 최신인지를 돌려준다. 주문은 실행하지 않는다.

---

## API Specs

### POST /api/trade-preflight

- 보유 내역, 사용자가 정한 비중 한도, 시세를 읽어 계산만 한다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 1~20자. 대문자로 바꿔 읽는다 |
| `entryPrice` | number | O | 0보다 큼 |
| `amount` | number | O | 진입 금액. 0보다 큼 |
| `stopPrice` | number | X | 손절가. 있으면 `stopLossRate` 보다 우선 |
| `stopLossRate` | number | X | -0.5 이상 0 미만. 서버가 가격으로 바꾼다 |
| `takeProfitPrices` | number[] | X | 최대 5개. 기본 `[]` |
| `mode` | string | X | `scalp`(기본), `long_term` |

#### Response — 200

```json
{
  "symbol": "BTC",
  "assetType": "crypto",
  "mode": "scalp",
  "orderExecution": false,
  "calculation": {
    "entryPrice": 100000, "stopPrice": 97000, "stopLossRate": -0.03,
    "takeProfitPrices": [106000], "amount": 500000,
    "riskRewardRatio": 2, "maxLossAmount": 15000, "maxLossRate": 0.03,
    "maxLossOfTotalRate": 0.0015, "targetGainAmount": 30000, "targetGainRate": 0.06,
    "projectedWeight": 0.2, "maxSingleAssetWeight": 0.6
  },
  "portfolioImpact": { "totalValue": 10000000, "existingSymbolValue": 1600000, "projectedTotalValue": 10500000, "projectedSymbolValue": 2100000, "projectedWeight": 0.2 },
  "checklist": [],
  "warnings": [],
  "dataFreshness": { "priceUpdatedAt": "2026-12-03T01:00:00.000Z", "stale": false }
}
```

| 필드 | 설명 |
|---|---|
| `orderExecution` | 항상 `false` |
| `assetType` | 시세가 정한다. 시세를 모르면 코인. 비중은 같은 자산 종류 보유끼리 계산한다 |
| `calculation.stopPrice` | `stopLossRate` 를 보냈으면 서버가 바꾼 가격 |
| `calculation.stopLossRate` | `stopPrice` 를 보냈으면 `null` |
| `calculation.targetGainAmount` · `targetGainRate` | 첫 목표가에 닿았을 때 손익. 목표가를 넣었을 때만 |
| `calculation.maxSingleAssetWeight` | 사용자가 정한 한도. 정한 적이 없으면 0.6 |
| `checklist` | 손절 기준, 손익비(1.5 이상), 집중도 |
| `warnings` | `missing_stop_price`, `weak_risk_reward`, `concentration_risk`, `stale_price` |
| `dataFreshness.stale` | 시세가 10분보다 오래되면 `true` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 요청 값 형식이 틀림 |
| 401 | 로그인하지 않음 |

---

## API Integration

### 1. 요청 조건

- 로그인한 사용자만 부른다.
- 화면은 계산 결과를 그대로 보여 준다. 서버는 목표가를 대신 만들지 않는다.

### 2. 응답 → 화면 매핑

| 값 | 화면 |
|---|---|
| `calculation` | 손익비, 최대 손실, 비중 |
| `assetType` | 비중 분모의 자산 종류 이름 |
| `warnings` | 경고 |

### 3. 조회 동작

- 요청마다 새로 계산한다. 저장하지 않는다.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 손절 기준 없음 | 최대 손실 `null` 과 `missing_stop_price` |
| 손익비 1.5 미만 | `weak_risk_reward` |
| 비중 한도 초과 | `concentration_risk` |
| 오래된 시세 | `stale_price` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 없음 | 주기 작업 없이 요청 때만 계산한다 |

### 6. 검증

- 계산만 하고 어떤 주문도 만들지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 본문 전체 이 파일
- **2026-10-29**: 전수 조사로 구현 위치 정정(코치 영역)
- **2026-05-25**: 처음 씀
