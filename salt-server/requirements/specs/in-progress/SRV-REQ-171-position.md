---
id: SRV-REQ-171
split_from: SRV-REQ-029
feature: F006
area: srv
kind: API
title: "투자 > 포지션 > 요약 · 자산 흐름 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

포지션 요약과 리스크 레이더, 기간별 평가금 흐름 API 를 정의한다.

보유가 없으면 0 대신 `empty: true` 를 돌려주고, 기간을 바꾸면 흐름 API 만 다시 부른다.

---

## API Specs

응답은 `{ "success": true, "message": …, "data": … }` 모양이고 아래는 `data` 만 적는다.

### GET /api/portfolio/position

#### Response — 200

```json
{ "empty": false,
  "hero": { "totalValueKrw": 1250000, "unrealizedProfitKrw": 50000, "unrealizedProfitRatePct": 4.17, "investedKrw": 1200000,
    "holdingsCount": 3, "topWeight": { "symbol": "BTC", "assetType": "crypto", "pct": 62.0 }, "return30dPct": null },
  "radar": [{ "key": "concentration", "value": 62, "raw": 62, "limit": 60, "breached": true, "reasonCode": "over_limit", "subject": "BTC" }],
  "unvaluedSymbols": [], "degraded": false, "degradedReasons": [] }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `empty` | boolean | `true` 면 `hero`, `radar` 가 `null` |
| `hero.*Krw` | 정수 | 원 |
| `hero.unrealizedProfitRatePct` | number \| null | 원금이 0 이면 `null` |
| `hero.topWeight` | object \| null | |
| `hero.return30dPct` | number \| null | 30일 전부터 들고 있었을 때만 |
| `radar` | 4개 | `concentration`, `volatility`, `drawdown`, `news` 순 |
| `radar[].value` | number \| null | 재료 부족이면 `null`, `reasonCode: insufficient_data` |
| `unvaluedSymbols` | string[] | 현재가가 없는 종목 |
| `degradedReasons` | `unvalued_holding` \| `timeline_truncated` \| `missing_close` \| `flow_unavailable` \| `news_unavailable` | |

---

### GET /api/portfolio/position/flow

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `range` | `1w` \| `1m` \| `3m` \| `1y` | 아니오 | 기본 `1m` |

#### Response — 200

```json
{ "range": "1m", "points": [{ "date": "2026-11-18", "valueKrw": 1250000 }],
  "maxDrawdown": { "pct": -8.4, "peakDate": "2026-11-02", "troughDate": "2026-11-10" },
  "periodReturnPct": 3.1, "missingSymbols": [], "degraded": false, "degradedReasons": [] }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `points[].date` | string | KST 날짜 |
| `maxDrawdown` | object \| null | |
| `periodReturnPct` | number \| null | 입출금을 뺀 수익률 |
| `degradedReasons` | `timeline_truncated` \| `missing_close` | |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 모르는 `range` |
| 401 | 로그인하지 않았다 |

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 새 값 | 거래를 저장한 뒤 다시 조회하면 새 값이 온다 |
| 예측 | 예상 수익과 목표가 필드는 없다 |
| 옛 `/api/portfolio/performance` | 기존 응답 그대로 남아 있다 |

### 2. 응답 → 화면 매핑

| 값 | 화면 |
|---|---|
| `empty: true` | 보유 없음 상태. 0 을 그리지 않는다 |
| `value: null` 축 | 데이터 부족 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀. 응답 모양은 지금 코드 기준
  - FR: FR-40, FR-41, FR-43, FR-44 (SRV-REQ-029 에서 나눔)
- **2026-11-18**: 구현. 경로는 `/api/portfolio/position`, 1년 구간은 새 `flow` 경로로
