---
id: BFF-REQ-082
split_from: BFF-REQ-040
feature: F011
area: bff
kind: API
title: "투자 > 국내 주식 > 실시간 시세 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-10-08
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §BFF/API 영향 · §슬라이스 순서 2
---

## Summary

국내 종목 실시간 시세를 WebSocket으로 받는 방법을 정의한다.

화면이 보는 종목만 구독하고, 0.5초마다 최신 값을 받는다.

---

## API Specs

### WS `subscribe` (`assetType: "kr_stock"`)

- 코인과 같은 WebSocket에서 `assetType`을 붙여 구독한다. `unsubscribe`도 같다.

**Request Body**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `assetType` | `kr_stock` | 예 | 국내 |
| `symbols` | string[] | 예 | 영문 대문자와 숫자 6자리 |
| `token` | string | - | 없으면 연결 쿠키를 쓴다 |

**Response — 메시지**

```json
{ "type": "price_update", "data": { "assetType": "kr_stock", "symbol": "005930", "currentPrice": 71200, "change24h": 1.14, "change24hAmount": 800, "timestamp": "2026-12-03T01:00:00.000Z" } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `change24h` · `change24hAmount` | number | 전일 종가 대비 등락률과 금액 |

- 구독 응답은 `{ "type": "subscribed", "assetType": "kr_stock", "symbols": [...] }`이다. 코인 `price_update`에는 `assetType: "crypto"`가 붙는다.

**Error**

| 코드 | 경우 |
|---|---|
| `INVALID_SYMBOLS` | 종목 형식 |
| `KR_STOCK_AUTH_REQUIRED` | 토큰 없음, 서버 401 |
| `KR_STREAM_LIMIT` | 상한 초과 |

---

## API Integration

### 1. 요청 조건

- 사용자 연결마다 서버 스트림을 따로 연다. 서버가 연결마다 토큰을 판정한다.
- 토큰은 메모리에만 둔다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 구독한 종목 | 0.5초마다 최신 값만 보낸다 |
| 모양이 틀린 체결 | 그 체결만 버린다 |
| 업비트 구독 | 국내 종목을 섞지 않는다 |

### 3. 조회 동작

| 항목 | 동작 |
|---|---|
| 서버가 4xx로 거절하거나 꺼짐 | `error`를 보내고 다시 열지 않는다 |
| 끊김, 5xx | 1, 2, 5, 10, 30초 간격으로 다시 연다 |
| 45초 무응답 | 끊긴 것으로 본다 |
| 연결 종료 | 서버 연결도 끊는다 |
| 상한 | 사람 20, 게스트 20, 연결당 100종목 |

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 상한 초과 | `KR_STREAM_LIMIT` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 국내 표와 상세 | 현재가 |

### 6. 검증

- 구독을 모두 풀면 서버 연결을 닫는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6~10 이 파일
- **2026-11-10**: 게스트 쿠키 허용, 상한 분리
- **2026-10-08**: 초판
