---
id: SRV-REQ-042
feature: F011
area: server
kind: API
title: "시장 > 국내 주식 > 시장 요약 띠 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 시장]
created: 2026-10-30
revised: 2026-12-03
status: done (2026-11-02 — 원/달러 칸은 범위에서 뺌)
---

## Summary

국내 주식 탭 위 시장 요약 띠가 쓰는 조회 API 를 정의한다.

코인 요약 띠(SRV-REQ-036)와 같은 열로 내려, 대표 지수 1칸(큰 스파크라인), 작은 칸 9개, 상승 · 보합 · 하락 수, 다가오는 국내 일정, 오늘 시장 조치를 보여 준다.

---

## API Specs

### GET /api/market/kr/summary

- 국내 요약 한 벌을 돌려준다. 사람 토큰이나 게스트 토큰이 있으면 읽는다.
- 저장된 값만 읽고 요청 때 KIS 를 부르지 않는다.

#### Response — 200

`data` 만 적는다.

```json
{
  "assetClass": "kr_stock",
  "changeBasis": "prev_close",
  "featured": {
    "symbol": "0001", "kind": "index", "koreanName": "코스피", "logoUrl": null,
    "currentPrice": 2650.12, "change24h": 0.84, "change24hAmount": 22.1, "tags": [],
    "sparkline": [2630.1, 2641.5, 2650.12],
    "high24h": 2655.4, "low24h": 2628.9, "tradeValue24h": 9800000000000,
    "priceUpdatedAt": "2026-11-02T06:30:00.000Z"
  },
  "items": [],
  "sparklineWindowMinutes": 390,
  "sparklineDate": "2026-11-02",
  "breadth": { "up": 812, "down": 640, "flat": 120, "total": 1572 },
  "headlines": [],
  "schedule": [{ "kind": "kr_cpi", "eventAt": "2026-11-03T23:00:00.000Z", "daysUntil": 2 }],
  "marketActions": [],
  "degraded": false
}
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `assetClass` | `kr_stock` | |
| `changeBasis` | `prev_close` | 등락 기준은 전일 종가다 |
| `featured` | 칸 \| null | 대표 지수 |
| `items` | 칸[] | 작은 칸. 최대 9개 |
| `sparklineWindowMinutes` | number | `390`. 정규장 길이 |
| `sparklineDate` | string \| null | 선을 그린 KST 날짜(대표 기준) |
| `breadth` | `{ up, down, flat, total }` \| null | 코스피와 코스닥 합. 센 값이 없으면 `null` |
| `headlines` | `[]` | 늘 빈 배열 |
| `schedule` | 일정[] | 다가오는 국내 일정 3건까지. 35일 안에서 찾는다 |
| `schedule[].kind` | string | `kr_bok_rate` \| `kr_cpi` \| `kr_trade` \| `kr_quad_expiry` |
| `schedule[].eventAt`, `daysUntil` | string, number | 시각과 KST 달력 날짜 차이(오늘 0) |
| `marketActions` | 조치[] | 오늘 서킷브레이커와 사이드카. 끝난 것도 그날은 남는다 |
| `marketActions[]` | | `market`, `kind`, `stage`, `direction`, `startedAt`, `endedAt`, `resumesAt`, `source`(`feed` \| `inferred`), `active` |
| `degraded` | boolean | 일부를 못 읽었다 |

칸 하나의 필드는 아래와 같다.

| 필드 | 타입 | 설명 |
|---|---|---|
| `symbol` | string | 지수 코드 4자리 또는 종목 코드 6자리 |
| `kind` | `index` \| `stock` | 지수 칸은 상세 화면이 없어 링크가 없다 |
| `koreanName` | string | |
| `logoUrl` | string \| null | 지수는 `null` |
| `currentPrice`, `change24hAmount` | number | 현재 값과 전일 대비. 지수는 소수 둘째 자리, 종목은 원 정수 |
| `change24h` | number | 전일 종가 대비 등락률(%). 이름은 코인 칸과 같다 |
| `tags` | `["wide_move"]` \| `[]` | 등락률 절댓값이 5% 이상이면 붙는다 |
| `sparkline` | number[] \| null | 5분 간격 값. 없으면 `null` |
| `high24h`, `low24h`, `tradeValue24h` | number \| null | 당일 고가, 저가, 거래대금. 못 받으면 `null` |
| `priceUpdatedAt` | string | |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 토큰이 없거나 틀리다 |
| 503 `KR_STOCK_DISABLED` | 국내 기능이 꺼져 있다 |

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 파라미터 | 없다 |
| 응답 시간 | 100ms 안. 측정 p50 15ms, p95 45ms |
| 쿼리 | 8회를 두 번에 나눠 병렬로 읽는다. 먼저 지수 현재값, 지수 분 기록, 대상 종목, 일정, 시장 조치, 다음에 종목 현재가와 5분봉 |

### 2. 응답 → 화면 매핑

| 화면 | 값 |
|---|---|
| 대표 칸 | 설정 `KR_SUMMARY_FEATURED`(기본 `0001` 코스피). 값과 등락은 `kr_index_quotes`, 선은 지수 분 기록(DB-REQ-035)을 5분 칸의 마지막 값으로 줄인 것(390점에서 78점) |
| 작은 칸 지수 | 설정 `KR_SUMMARY_ITEMS`(기본 `1001` 코스닥) |
| 작은 칸 종목 | 남은 자리를 보유 상위, 관심, 시총 상위 순의 종목으로 채운다. 기본 8종목 |
| 종목 선 | 저장된 5분봉(`price_history`, `kr_stock`, `5m`) |
| 태그 | 코인 요약과 같은 판정. 문턱 `KR_SUMMARY_WIDE_MOVE_RATE`(기본 5) |
| 등락 금액 | 역산하지 않고 저장된 전일 대비 값 |

- 원/달러 칸은 두지 않는다.
- 설정에 적은 지수는 수집 대상(`KIS_SUMMARY_INDICES`, 기본 `0001,1001`)에 더해져 분 기록이 쌓인다.
- 작은 칸 종목은 수집 순서 맨 앞이라 현재가와 5분봉이 먼저 쌓인다.

### 3. Empty / Error

| 상황 | 결과 |
|---|---|
| 5분봉이 없는 종목 | 칸은 남고 `sparkline: null`, `degraded: true` |
| 지수 분 기록, 5분봉, 일정, 시장 조치 읽기 실패 | 그 값만 비우고 `degraded: true`. 전체를 실패시키지 않는다 |
| 일정 없음 | `schedule: []` |

### 4. 배치

| 위치 | 내용 |
|---|---|
| 중계 | BFF (BFF-REQ-044) |
| 화면 | 국내 주식 탭 요약 띠 (FE-REQ-050) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀. 접근 범위(로그인 사용자와 게스트)는 지금 코드 기준
  - FR: FR-1~8 이 파일
- **2026-11-10**: 소유자 전용을 없애고 게스트도 읽게 함(`ADR-011`)
- **2026-11-06**: 응답에 `marketActions` 추가(`SRV-REQ-051` FR-3)
- **2026-11-02**: 구현 완료(`8d210740`). 원/달러 칸은 모의 키가 거부해 뺌, 일정은 `schedule` 필드로, 쿼리 수 4회 이하를 8회로 정정
- **2026-10-30**: 신규
