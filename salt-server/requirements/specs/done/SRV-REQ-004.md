---
id: SRV-REQ-004
title: "코치 > 익절 · 손절 계획 API 정의"
priority: medium
labels: [API 정의, API 연동, 코치]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

보유 코인마다 손실 제한, 첫 익절 검토, 추세 유지 가격을 알려주는 API를 정의한다.

종목마다 상태 하나와 단계별 가격, 지금 가격과의 거리를 준다. 이 가격은 다시 살펴볼 지점이지 목표가가 아니다.

---

## API Specs

### GET /api/profit-plan

- 내 코인 보유마다 단계 계획을 만든다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | X | 1~20자. 그 보유 종목만 |

#### Response — 200

```json
{
  "status": "active",
  "plans": [
    {
      "symbol": "BTC",
      "status": "hold_plan",
      "currentPrice": 0,
      "averageBuyPrice": 0,
      "totalQuantity": 0,
      "currentValue": 0,
      "unrealizedProfit": 0,
      "unrealizedProfitRate": 0,
      "stages": [{ "price": 0, "gapFromCurrent": 0 }],
      "basis": "volatility",
      "warnings": [],
      "generatedAt": "2026-12-03T00:00:00.000Z"
    }
  ]
}
```

| 필드 | 설명 |
|---|---|
| `status` | `active` \| `empty` |
| `plans[].status` | `take_profit_review` · `stop_loss_review` · `raise_stop_review` · `hold_plan` |
| `plans[].stages[]` | 손실 제한, 1차 익절 검토, 추세 유지 구간. `price`, `action`, `ratio`, `gapFromCurrent` |
| `plans[].basis` | `volatility` \| `fixed` |
| `plans[].warnings` | 안내 문장 |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 로그인하지 않았다 |

---

## API Integration

### 1. 요청 조건

- 로그인한 사용자의 코인 보유만 읽는다.

### 2. 응답 → 화면 매핑

| `basis` | 가격선의 근거 |
|---|---|
| `volatility` | 그 종목의 20일 가격 변동 폭의 배수 |
| `fixed` | 변동 폭을 모를 때의 고정 비율. 0.92배, 1.12배, 1.25배 |

### 3. 조회 동작

- 변동 폭은 보유 종목 전부를 한 번에 읽는다.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 보유 없음 | `status: empty` |
| 변동 폭 없음 또는 읽기 실패 | `basis: fixed` |

### 5. 검증

- 아무것도 주문하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 요구 번호 없음
- **2026-10-29**: 구현 위치 정정. `src/coach/application/ListProfitPlans.ts`
- **2026-05-25**: 신규
