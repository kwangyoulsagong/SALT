---
id: FE-REQ-299
split_from: FE-REQ-012
feature: F000
area: fe
kind: API
title: "투자 > 시장 목록 · 차트 · 종목 뉴스 API 정의"
priority: high
labels: [API 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코인 시장 목록, 차트, 종목 뉴스의 API를 정의한다.

실시간 목록과 오른쪽 미리보기, 종목 상세에서 쓴다.

---

## API Specs

### 시장 목록

- 코인 시세 목록을 받는다.

`GET /api/investment/market/overview`

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `page` | number | O | 1부터 |
| `limit` | number | O | 목록 화면은 100 |
| `sort` | string | X | `trade_value`, `change`, `price`, `name`. 빈 값은 전체 |
| `order` | string | X | `asc`, `desc` |
| `period` | string | X | `1d`, `7d`, `1m`, `3m`, `6m`, `1y`. 빈 값은 실시간 |
| `search` | string | X | 검색어 |

#### Response — 200

```json
{ "items": [ { "symbol": "BTC", "market": "…", "koreanName": "비트코인", "englishName": "Bitcoin", "currentPrice": 0, "change24h": 0, "high24h": 0, "low24h": 0, "volume24h": 0, "tradeValue24h": 0, "logoUrl": "…", "priceUpdatedAt": "…" } ] }
```

---

### 차트

- 종목의 봉을 받는다. 최신 봉이 앞에 온다.

`GET /api/investment/crypto/:symbol/chart`

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `period` | string | O | `minute`, `day`, `week` |
| `unit` | number | O | 분봉은 1, 5, 15, 60. 일봉과 주봉은 1 |
| `count` | number | O | 미리보기 30, 상세 200 |

#### Response — 200

```json
{ "data": [ { "timestamp": "…", "open": 0, "high": 0, "low": 0, "close": 0, "volume": 0 } ] }
```

- 일봉은 `timestamp` 대신 `date`로 온다.

#### Error

| 코드 | 경우 |
|---|---|
| 422 | 모르는 `period` |

---

### 종목 뉴스

- 종목의 뉴스를 받는다. 로그인 없이 부를 수 있다.

`GET /api/app/news?symbol=&limit=`

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 종목 코드 |
| `limit` | number | O | 개수 |

#### Response — 200

```json
{ "items": [ { "id": "…", "title": "…", "summary": null, "imageUrl": null, "source": "…", "url": "…", "publishedAt": "…", "tag": null } ] }
```

| 필드 | 설명 |
|---|---|
| `summary`, `imageUrl` | 없으면 `null` |
| `viewCount` | 서버가 줄 때만 있다 |
| `tag` | 뉴스 종류 태그. 없을 수 있다 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-2, FR-4, FR-30, FR-50, FR-51
- **2026-11-20**: 등락과 고가, 저가의 이름표를 「전일 대비」, 「당일」로 바꿈. 필드 이름은 그대로
- **2026-11-17**: 심리, 스마트 머니 응답 타입 삭제
- **2026-11-12**: 뉴스에 `tag` 추가
- **2026-11-09**: 시장 목록 항목에 판정 값 추가
- **2026-10-30**: `period`에 `week` 추가
