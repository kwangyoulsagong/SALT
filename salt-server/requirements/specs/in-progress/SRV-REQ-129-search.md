---
id: SRV-REQ-129
split_from: SRV-REQ-009
feature: F000
area: srv
kind: API
title: "투자 > 종목 검색 API 정의"
priority: high
labels: [API 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 검색 API를 정의한다.

검색어가 비면 관심과 보유를 합친 추적 목록을 준다. 게스트도 읽는다.

---

## API Specs

### GET /api/investment/search

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `q` | string | X | 30자 이하. 기본 빈 값 |
| `assetType` | `crypto` \| `kr_stock` | X | 미국 주식은 시세 원천이 없다 |
| `limit` | int | X | 1 이상. 기본 20 |

#### Response — 200

```json
{
  "items": [
    { "assetType": "crypto", "symbol": "BTC", "name": "비트코인", "logoUrl": "…", "currentPrice": 0, "changeRate": 0, "isTracked": true, "isHeld": false }
  ],
  "tracked": { "count": 0, "limit": 0 }
}
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 형식 위반 |
| 401 | 사람 토큰도 게스트 토큰도 없음 |

---

## API Integration

### 1. 요청 조건

- 로그인했으면 별 표시(관심)를 함께 채운다.
- 시장 개요와 다른 경로다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-30, FR-31 이 파일
