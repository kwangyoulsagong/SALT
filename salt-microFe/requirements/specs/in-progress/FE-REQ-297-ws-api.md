---
id: FE-REQ-297
split_from: FE-REQ-012
feature: F000
area: fe
kind: API
title: "투자 > 실시간 시세 WebSocket API 정의"
priority: high
labels: [API 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

실시간 시세 WebSocket의 메시지를 정의한다.

실시간 목록, 차트, 시장 요약, 국내 주식 시세에서 쓴다.

---

## API Specs

### 연결

- 연결 하나를 모든 화면이 함께 쓴다.

`WS ws://localhost:4002` (환경 변수 `NEXT_PUBLIC_WEBSOCKET_URL`이 있으면 그 주소)

#### 보내는 메시지

| `type` | 필드 | 설명 |
|---|---|---|
| `subscribe` | `symbols` | 코인 가격 구독 |
| `unsubscribe` | `symbols` | 코인 가격 구독 해제 |
| `subscribe` | `assetType: "kr_stock"`, `symbols` | 국내 주식 체결 구독 |
| `unsubscribe` | `assetType: "kr_stock"`, `symbols` | 국내 주식 체결 구독 해제 |
| `subscribe_candle` | `symbol`, `timeframe` | 봉 구독 |
| `unsubscribe_candle` | `symbol`, `timeframe` | 봉 구독 해제 |

- `timeframe`: `1m`, `5m`, `1h`

#### 받는 메시지

```json
{ "type": "price_update", "data": { "assetType": "crypto", "symbol": "BTC", "currentPrice": 0, "change24h": 0, "change24hAmount": 0, "timestamp": "…" } }
```

| `type` | 설명 |
|---|---|
| `price_update` | 가격. `assetType`이 없으면 코인이다. `change24hAmount`가 없으면 이전 값을 둔다 |
| `candle` | `symbol`, `timeframe`, `data`(`timestamp`는 봉 시작 시각 epoch ms, `open`, `high`, `low`, `close`, `volume`) |
| `connected`, `subscribed`, `unsubscribed`, `subscribed_candle`, `unsubscribed_candle`, `pong` | 확인 응답 |
| `error` | `message`, 국내 주식이면 `assetType`과 `code` |

#### Error

| 코드 | 경우 |
|---|---|
| `KR_STOCK_AUTH_REQUIRED` | 국내 주식 구독에 유효한 토큰이 없음 |
| `KR_STOCK_DISABLED` | 국내 주식 기능이 꺼짐 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-26, FR-53
- **2026-09-21**: 구독 해제 메시지를 보내게 함
