---
id: SRV-REQ-130
split_from: SRV-REQ-009
feature: F000
area: srv
kind: API
title: "투자 > 관심 종목과 시세 API 정의"
priority: high
labels: [API 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

관심 종목, 시장 개요, 코인 차트 API의 계약을 정의한다.

모르는 값은 조용히 기본값으로 바꾸지 않고 오류를 준다.

---

## API Specs

### POST /api/investment/watchlist

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `assetType` | `crypto` \| `stock` \| `kr_stock` | O | |
| `symbol` | string | O | 국내는 6자리 코드 |
| `name` | string | 조건 | 국내는 비워도 서버가 채운다 |

#### Error

| 코드 | 경우 |
|---|---|
| 409 `TRACKED_ASSET_LIMIT` | 상한 초과. `trackedCount`, `trackedLimit` 를 함께 준다 |

### GET /api/investment/watchlist

#### Response — 200

| 필드 | 설명 |
|---|---|
| 항목 | `currentPrice`, `priceChange24h`, `lastUpdated`, `isHeld` |
| `tracked` | `{ count, limit }` |

### GET /api/investment/market/overview

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `page` | int | X | 기본 1 |
| `limit` | int | X | 기본 100 |
| `sort` | `trade_value` \| `change` \| `price` \| `name` | X | 그 밖이면 `trade_value` |
| `order` | `asc` \| `desc` | X | `asc` 만 오름차순 |
| `period` | `realtime` \| `1d` \| `7d` \| `1m` \| `3m` \| `6m` \| `1y` | X | 비면 `realtime` |
| `search` | string | X | 검색어 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `periodChange` | 기준 시세가 없으면 null |
| `moveCard` | 등락 카드 |

#### Error

| 코드 | 경우 |
|---|---|
| 422 | 모르는 `period` |

### GET /api/investment/crypto/:symbol/chart

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `period` | `minute` \| `day` \| `week` | X | 없으면 `day` |

- `week` 응답은 일봉과 같은 모양이다.

#### Error

| 코드 | 경우 |
|---|---|
| 422 | 그 밖의 `period`. 예: `month` |
| 404 `MARKET_SYMBOL_NOT_FOUND` | 모르는 심볼 |

---

## API Integration

### 1. 요청 조건

- 관심 목록은 로그인이 필요하다.

### 2. Empty / Error

| 경로 | 모르는 심볼 |
|---|---|
| 코인 가격, 심리, 차트 | 404 `MARKET_SYMBOL_NOT_FOUND` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-9, 10, 11, 32, 33 이 파일
