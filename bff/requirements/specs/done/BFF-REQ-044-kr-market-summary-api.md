---
id: BFF-REQ-044
feature: F011
area: bff
kind: API
title: "투자 > 국내 주식 > 시장 요약 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-10-30
revised: 2026-12-03
status: done (2026-11-02)
source: salt-server/requirements/specs/done/SRV-REQ-042-kr-market-summary-band-api.md
---

## Summary

국내 주식 탭 위쪽 요약 띠의 API를 정의한다.

지수와 대표 종목의 현재가, 전일 대비, 작은 차트, 오늘 오른 종목과 내린 종목 수, 다가오는 일정, 시장 조치를 한 번에 받는다.

---

## API Specs

### GET /api/app/market/kr/summary

- 국내 시장 요약을 읽는다. 로그인이 필요하다(게스트 포함).

**Response — 200**

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "assetClass": "kr_stock",
    "changeBasis": "prev_close",
    "featured": null,
    "items": [
      { "symbol": "005930", "kind": "stock", "name": "삼성전자", "logoUrl": null,
        "currentPrice": 71200, "change24h": 1.14, "change24hAmount": 800,
        "tags": ["wide_move"], "sparkline": [70400, 71200], "high24h": 71500, "low24h": 70200, "tradeValue24h": null }
    ],
    "sparklineWindowMinutes": 5,
    "sparklineDate": "2026-12-02",
    "breadth": { "up": 512, "flat": 80, "down": 340, "total": 932 },
    "headlines": [],
    "schedule": [{ "kind": "kr_cpi", "eventAt": "2026-12-04T00:00:00.000Z", "daysUntil": 2 }],
    "marketActions": [],
    "degraded": false
  }
}
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `items[].kind` | `index` \| `stock` | 지수는 로고가 없다 |
| `change24h` · `change24hAmount` | number | 전일 종가 대비 |
| `tags` | string[] | `wide_move` |
| `high24h` · `low24h` · `tradeValue24h` | number \| null | 못 받으면 `null` |
| `breadth` | object \| null | 합이 0이면 `null` |
| `headlines` | [] | 항상 빈 배열 |
| `marketActions` | array | 서킷브레이커, 사이드카 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 404 | 서버 404 그대로 |

---

## API Integration

### 1. 요청 조건

- 서버 `GET /market/kr/summary`를 0.8초까지 기다리고 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 모르는 태그, 일정 종류, 시장 조치 | 버린다 |
| 금액 | 서버가 반올림한 값 그대로 |
| 서버 `degraded` | 그대로 |

- 이름과 뜻은 코인 요약과 같고, 국내에만 `kind` · `sparklineDate` · `schedule` · `marketActions`가 있다.

### 3. 조회 동작

- 캐시하지 않는다. 지수는 화면이 1분마다 다시 읽는다.
- 종목 가격은 국내 WebSocket을 쓴다(`BFF-REQ-040`).

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 503 `KR_STOCK_DISABLED` | 200 `status: "disabled"` |
| 그 밖의 5xx, 시간 초과, 모양이 틀림 | 200 `status: "unavailable"` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 국내 주식 탭 위쪽 | 요약 띠 |

### 6. 검증

- 서비스 시험과 모양 변환 시험이 있다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 이 파일
- **2026-11-20**: 등락 이름표를 전일 대비와 당일로 바로잡음(`SRV-REQ-061`)
- **2026-11-10**: F018로 게스트도 조회(`ADR-011`)
- **2026-11-06**: `marketActions` 추가(`BFF-REQ-051` FR-2)
- **2026-11-02**: 구현, done(`2018f8c6`)
- **2026-10-30**: 초판. 관련: `SRV-REQ-042`
