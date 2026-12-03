---
id: BFF-REQ-120
split_from: BFF-REQ-028
feature: F006
area: bff
kind: API
title: "투자 > 포지션 > 개요 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 포지션]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

보유 전체의 요약과 위험 네 축 API를 정의한다.

계산은 서버가 하고 BFF는 종목 이름과 로고를 붙인다.

---

## API Specs

### GET /api/app/portfolio/position

#### Response — 200

```json
{ "empty": false, "hero": { "totalValueKrw": 1200000, "unrealizedProfitKrw": 50000, "unrealizedProfitRatePct": 4.3, "investedKrw": 1150000, "holdingsCount": 1, "topWeight": { "symbol": "BTC", "assetType": "crypto", "pct": 100, "name": "비트코인", "logoUrl": null }, "return30dPct": null }, "radar": [{ "key": "concentration", "value": 80, "raw": 100, "limit": 40, "breached": true, "reasonCode": "over_limit", "subjectName": "비트코인" }], "degraded": false, "degradedReasons": [], "namesDegraded": false }
```

| 필드 | 설명 |
|---|---|
| `empty` | 보유 0 |
| `hero.return30dPct` | 30일 전부터 들고 있지 않았으면 `null` |
| `radar[].key` | `concentration` · `volatility` · `drawdown` · `news` |
| `radar[].value` | 0~100. 재료가 모자라면 `null`이며 0으로 바꾸지 않는다 |
| `radar[].reasonCode` | `over_limit` · `within_limit` · `insufficient_data` |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. 서버 `GET /api/portfolio/position`을 부른다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 모르는 축 | 뺀다 |
| 이름을 못 붙임 | 심볼이나 코드를 쓰고 `namesDegraded: true` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8 · 31 BFF-REQ-028 · FR-49 · 29 BFF-REQ-118 · FR-32 BFF-REQ-119 · FR-40~42 BFF-REQ-120 · 028-06 · FR-43 · 44 BFF-REQ-122 · FR-26 · 45 · 48 BFF-REQ-101 · FR-20~25 · 27 · 28 · 30 홈은 BFF-REQ-046으로 대체 · FR-46 · 47 설정 한 화면은 만들지 않음
- **2026-11-19**: 대화 보관 한도(`keep`), `INVALID_CURSOR`, 패널 배치 구현, 경로를 `/api/app/coach/panel-layout`으로 정정, 답 링크 `plan` 추가
- **2026-11-18**: 대화, 카드, 브리핑, 포지션, 거래 기록, 알림 구현. 포지션 경로를 `/api/app/portfolio/position`으로 정정
- **2026-11-06**: 옛 3단계 온보딩 계약 은퇴(`BFF-REQ-046`)
- **2026-09-21**: 홈 3블록, 포지션, 알림, 설정 계약 추가(`ADR-002`)
