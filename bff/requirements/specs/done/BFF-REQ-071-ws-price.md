---
id: BFF-REQ-071
split_from: BFF-REQ-035
feature: F006
area: bff
kind: API
title: "투자 > 실시간 시세 > WebSocket 등락 금액 API 정의"
priority: high
labels: [API 정의, 투자]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

실시간 시세 메시지의 등락 금액을 정의한다.

WebSocket `price_update`에 거래소의 등락 금액을 `change24hAmount`로 실어, 화면의 등락 금액이 실시간으로 바뀐다.

---

## API Specs

### WebSocket price_update

- 구독한 종목의 시세를 보낸다.

```json
{
  "type": "price_update",
  "data": { "assetType": "crypto", "symbol": "BTC", "currentPrice": 95000000, "change24h": 1.2, "change24hAmount": 1100000, "timestamp": "2026-12-03T01:00:00.000Z" }
}
```

| 필드 | 설명 |
|---|---|
| `change24h` | 등락률(%) |
| `change24hAmount` | 거래소의 `signed_change_price`. 값이 없으면 `null` |

---

## API Integration

### 1. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 가격이나 등락률이 없는 시세 | 보내지 않는다 (`BFF-REQ-058`) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4 이 파일
- **2026-09-22**: 신설
