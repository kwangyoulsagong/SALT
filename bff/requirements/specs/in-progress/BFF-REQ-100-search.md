---
id: BFF-REQ-100
split_from: BFF-REQ-008
feature: F000
area: bff
kind: API
title: "공통 > 검색 > 종목 검색 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 검색 API를 정의한다.

코인과 국내 주식을 한 번에 찾아 가격, 등락률, 추적 · 보유 여부와 추적 수를 내려준다.

---

## API Specs

### GET /api/app/search

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `q` | string | 아니오 | 30자 이하 |
| `assetType` | string | 아니오 | `crypto` · `kr_stock` |
| `limit` | integer | 아니오 | 1~30, 기본 20 |

#### Response — 200

```json
{ "success": true, "data": { "items": [{ "assetType": "crypto", "symbol": "BTC", "name": "비트코인", "logoUrl": null, "currentPrice": 95000000, "changeRate": 1.2, "isTracked": true, "isHeld": false }], "tracked": { "count": 3, "limit": 10 } } }
```

| 필드 | 설명 |
|---|---|
| `currentPrice` · `changeRate` | 없으면 `null` |
| `isTracked` · `isHeld` | 서버 값. 게스트는 `null` |
| `tracked` | `count`는 보유가 아닌 관심 종목 수. 없으면 `null` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 파라미터가 범위 밖 |
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

- 서버 `GET /investment/search`를 400ms까지 기다리고 한 번 다시 시도한다.
- 캐시하지 않고, 검색어는 로그에서 가린다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-9 · 10 BFF-REQ-008 · FR-4 · 5 · 15~17 BFF-REQ-097 · FR-6 · 19 · 20 BFF-REQ-098 · FR-7 · 8 BFF-REQ-099 · FR-18 BFF-REQ-100 · FR-1~3 BFF-REQ-101 · FR-12 BFF-REQ-102. FR-11은 BFF-REQ-072, FR-21(목표 진행률)은 저축 API로 바뀜
- **2026-11-12**: 종목 뉴스의 서버 경로를 측정 태그가 붙는 경로로 바꿈
- **2026-11-06**: `GET /api/app/onboarding/status` 은퇴 (`BFF-REQ-046` FR-6)
- **2026-10-30**: 검색, 409 `TRACKED_ASSET_LIMIT`, 차트 `week` 추가
- **2026-10-28**: 알림 계약 구현
- **2026-09-22**: 닫은 경로 410
- **2026-09-21**: 검색, 북마크, 추적 상한 추가. 알림 1종 (`ADR-002`)
- **2026-09-18**: 관심 종목, 뉴스, 보유 요약, 초대 구현
