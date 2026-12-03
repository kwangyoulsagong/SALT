---
id: FE-REQ-301
split_from: FE-REQ-012
feature: F000
area: fe
kind: API
title: "투자 > 관심 종목 · 검색 API 정의"
priority: high
labels: [API 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

관심 종목과 종목 검색의 API를 정의한다.

별 버튼, 관심 종목 탭, 검색 화면에서 쓴다.

---

## API Specs

### 관심 종목 조회

- 내 관심 종목과 추적 개수를 받는다. 로그인이 필요하다.

`GET /api/app/watchlist`

#### Response — 200

```json
{ "items": [ { "id": "…", "assetType": "crypto", "symbol": "BTC", "name": "비트코인", "currentPrice": 0, "changeRate": 0, "priceStale": false, "logoUrl": null, "priceUpdatedAt": null, "isHeld": false } ], "tracked": { "count": 1, "limit": 10 } }
```

| 필드 | 설명 |
|---|---|
| `currentPrice`, `changeRate` | 없으면 `null`. 0이 아니다 |
| `priceStale` | 실시간 값이 아니면 `true` |
| `isHeld` | 보유 종목 |
| `tracked` | 보유가 아닌 관심 종목 수와 상한. 없으면 `null` |

---

### 관심 종목 추가

`POST /api/app/watchlist`

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `assetType` | string | O | `crypto`, `stock`, `kr_stock` |
| `symbol` | string | O | 종목 코드 |
| `name` | string | O | 종목 이름 |

#### Error

| 코드 | 경우 |
|---|---|
| 409 `TRACKED_ASSET_LIMIT` | 추적 상한을 넘음 |

---

### 관심 종목 삭제

`DELETE /api/app/watchlist/:id`

---

### 종목 검색

- 코인과 국내 주식을 한 번에 검색한다.

`GET /api/app/search?q=&assetType=&limit=20`

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `q` | string | O | 검색어. 비어 있으면 추적 목록(관심과 보유)이 온다 |
| `assetType` | string | X | 자산 종류. 없으면 전체 |
| `limit` | number | O | 20 |

#### Response — 200

```json
{ "data": { "items": [ { "assetType": "crypto", "symbol": "BTC", "name": "비트코인", "logoUrl": null, "currentPrice": 0, "changeRate": 0, "isTracked": false, "isHeld": false } ], "tracked": null } }
```

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-31, FR-51, FR-60, FR-61
- **2026-11-10**: 검색에 업종, 지수, 뉴스 묶음 조회가 더해짐(`BFF-REQ-054`)
- **2026-10-30**: 종목 검색 연결
- **2026-09-21**: 종목 검색을 호출 목록에 더함
