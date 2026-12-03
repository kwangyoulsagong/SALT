---
id: SRV-REQ-036
feature: F006
area: server
kind: API
title: "투자 > 시장 요약 > 코인 요약 조회 API 정의"
priority: high
labels: [API 정의, 투자]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

투자 화면 시장 요약 띠에 쓰는 공개 API를 정의한다.

보여 줄 종목과 순서, 태그, 전일 대비 등락 금액을 서버가 정해 주고, 대표 종목과 나머지 종목, 시장 분위기, 뉴스 3건을 함께 준다.

---

## API Specs

### GET /api/investment/market/summary

- 인증 없이 부른다.

#### Response — 200

```json
{
  "success": true,
  "message": "success",
  "data": {
    "featured": { "symbol": "BTC", "koreanName": "비트코인", "currentPrice": 100000000, "change24h": 1.2, "change24hAmount": 1185771, "tags": [], "sparkline": [99000000, 100000000] },
    "items": [],
    "sparklineWindowMinutes": 150,
    "breadth": { "up": 120, "down": 90, "flat": 5, "total": 215 },
    "headlines": [],
    "degraded": false
  }
}
```

| 필드 | 설명 |
|---|---|
| `featured` | 설정의 첫 종목. 목록에 없으면 `null` |
| `items[]` | 대표를 뺀 나머지 종목. 설정 순서 |
| `items[].symbol`, `koreanName`, `logoUrl` | 종목 |
| `items[].currentPrice`, `change24h` | 저장 시세의 현재가, 전일 대비 변동률(%) |
| `items[].change24hAmount` | 전일 대비 등락 금액(원 단위 반올림). 계산할 수 없으면 `null` |
| `items[].tags` | `wide_move` 또는 빈 배열 |
| `items[].sparkline` | 5분봉 30개 종가(시간순). 실패하면 `null` |
| `items[].high24h`, `low24h` | 당일 고가, 저가(오전 9시부터) |
| `items[].tradeValue24h` | 24시간 거래대금(원 단위 반올림) |
| `items[].priceUpdatedAt` | 시세 시각 |
| `sparklineWindowMinutes` | 150 |
| `breadth` | 활성 종목의 `up`, `down`, `flat`, `total`. 실패하면 `null` |
| `headlines[]` | 대표 종목 뉴스 최대 3건(`id`, `title`, `url`, `source`, `publishedAt`) |
| `degraded` | 일부를 못 받았는지 |

---

## API Integration

### 1. 요청 조건

| 설정 | 값 |
|---|---|
| `MARKET_SUMMARY_SYMBOLS` | 기본 `BTC,ETH,XRP,SOL,DOGE,ADA,TRX,SUI,AVAX,LINK`. 비면 서버가 뜨지 않는다 |
| `MARKET_SUMMARY_WIDE_MOVE_RATE` | 기본 5 |

- 목록에 없는(비활성) 종목은 빠진다.

### 2. 응답 → 화면 매핑

| 값 | 규칙 |
|---|---|
| `wide_move` | 변동률 절댓값이 5 이상. 방향을 말하지 않는다 |
| `change24hAmount` | 현재가 − 현재가 ÷ (1 + 변동률). 변동률이 −100% 이하이면 `null` |
| `headlines` | 9건을 받아 제목 끝의 ` - 매체`를 떼고 같은 제목을 합친다 |

- 프론트는 종목 목록이나 태그 기준을 갖지 않고 금액도 계산하지 않는다.

### 3. 조회 동작

| 항목 | 규칙 |
|---|---|
| 가격, 변동률 | 저장 시세를 쓴다. 실시간 갱신은 BFF WebSocket이 한다 |
| 스파크라인 | 종목별 1분 캐시 |

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 스파크라인 실패 | 오래된 캐시가 있으면 그것, 없으면 `null`과 `degraded: true` |
| 분위기 집계 실패 | `breadth: null`, `degraded: true` |
| 뉴스 실패 | 빈 배열, `degraded: true` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8 이 파일 · 국내 탭 요약은 `SRV-REQ-042`, `SRV-REQ-040` FR-49
  - 관련: `FE-REQ-010`, `FE-REQ-037`, `FE-REQ-075`, `FEATURE-006`, `SRV-REQ-008`, `SRV-REQ-061`
- **2026-11-20**: 시세 등락 기준 바로잡기
- **2026-11-02**: 국내 탭 요약 띠
- **2026-10-30**: 파일만 걸침
- **2026-10-26**: F011 슬라이스 6(국내 지수 · 투자자 순매수)
- **2026-09-22**: 신설 / 개정
