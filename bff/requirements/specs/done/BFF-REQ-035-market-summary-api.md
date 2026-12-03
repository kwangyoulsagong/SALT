---
id: BFF-REQ-035
feature: F006
area: bff
kind: API
title: "투자 > 시장 요약 > API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

투자 화면 위쪽 시장 요약 API를 정의한다.

대표 종목, 요약 종목, 오른 수와 내린 수, 대표 종목 뉴스를 로그인 없이 내려준다. 무엇을 요약할지는 서버가 정하고 BFF는 계산하지 않는다.

---

## API Specs

### GET /api/app/market/summary

- 시장 요약을 돌려준다. 로그인이 필요 없다.

#### Response — 200

```json
{
  "data": {
    "featured": { "symbol": "BTC", "name": "비트코인", "logoUrl": "https://...", "currentPrice": 95000000, "change24h": 1.2, "change24hAmount": 1100000, "tags": [], "sparkline": [94000000, 95000000], "high24h": 95500000, "low24h": 93800000, "tradeValue24h": 120000000000 },
    "items": [],
    "sparklineWindowMinutes": 1440,
    "breadth": { "up": 60, "down": 35, "flat": 5, "total": 100 },
    "headlines": [],
    "degraded": false
  }
}
```

| 필드 | 설명 |
|---|---|
| `featured` | 대표 종목. 없으면 `null` |
| `items[]` | `featured`와 같은 모양 |
| `*.change24hAmount` | 원 단위 등락 금액. 없으면 `null` |
| `*.tags` | 아는 태그는 `wide_move` 하나 |
| `sparklineWindowMinutes` | 작은 차트의 기간(분) |
| `breadth` | `up` · `down` · `flat` · `total` 또는 `null` |
| `headlines[]` | `id` · `title` · `url` · `source` · `publishedAt` |
| `degraded` | 일부가 빠졌는지 |

#### Error

| 코드 | 경우 |
|---|---|
| 4xx | 서버의 거절 그대로 |
| 500 | 서버 실패 |
| 504 `UPSTREAM_TIMEOUT` | 서버 시간 초과 |

---

## API Integration

### 1. 요청 조건

- 서버 `GET /investment/market/summary`를 부른다.
- 경로를 `/:symbol`보다 먼저 등록한다. 뒤에 두면 `summary`가 종목 이름으로 읽혀 401이 난다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 한글 이름 없음 | 종목 코드를 `name`으로 쓴다 |
| 모르는 태그 | 버린다 |
| 차트 점이 2개 미만 | `sparkline: null` |
| `breadth.total`이 0 | `breadth: null` |
| 뉴스 없음 | `headlines: []` |

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 시장 화면 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 이 파일 · FR-4 BFF-REQ-071
- **2026-11-20**: 등락 기준 표기를 전일 대비로 바로잡음 (`SRV-REQ-061` · `FE-REQ-075`). 계약 변경 없음
- **2026-09-22**: 신설. `breadth`, `headlines`, 고가 · 저가 · 거래대금 추가
