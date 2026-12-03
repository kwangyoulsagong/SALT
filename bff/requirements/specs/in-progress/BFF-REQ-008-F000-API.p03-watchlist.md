---
id: BFF-REQ-008-03
feature: F000
area: bff
kind: API
title: "공통 > 관심 종목 > API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

관심 종목 조회, 추가, 삭제 API를 정의한다.

관심 종목의 현재가와 등락률, 시세가 오래됐는지, 보유 여부와 추적 수를 내려준다. 판단 점수 같은 신호 값은 없다.

---

## API Specs

### GET /api/app/watchlist

#### Response — 200

```json
{ "items": [{ "id": "...", "assetType": "crypto", "symbol": "BTC", "name": "비트코인", "currentPrice": 95000000, "changeRate": 1.2, "priceStale": false, "logoUrl": null, "priceUpdatedAt": "2026-12-03T01:00:00.000Z", "isHeld": false }], "tracked": { "count": 3, "limit": 10 } }
```

| 필드 | 설명 |
|---|---|
| `priceStale` | 가격이 없거나 60초보다 오래됨 |
| `tracked` | `count`는 보유가 아닌 관심 종목 수. 서버가 안 주면 `null` |

### POST /api/app/watchlist

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `assetType` | string | 예 | 자산 종류 |
| `symbol` | string | 예 | 종목 |
| `name` | string | 조건 | `kr_stock`이 아니면 필수 |

- 응답 201, 본문 없음.

### DELETE /api/app/watchlist/:id

- 응답 204.

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 필수 값이 없다 |
| 401 | 토큰이 없다 |
| 409 `TRACKED_ASSET_LIMIT` | 추적 상한. `trackedCount`, `trackedLimit` 포함 |

---

## API Integration

### 1. 요청 조건

- 서버 `/investment/watchlist`를 부른다. 목록은 100건씩 최대 10쪽을 읽는다.
- 추가와 삭제는 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

- 가격은 BFF-REQ-009-03의 규칙을 따른다.

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 관심 종목 0건 | `items: []` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-9 · 10 BFF-REQ-008 · FR-4 · 5 · 15~17 BFF-REQ-008-02 · FR-6 · 19 · 20 BFF-REQ-008-03 · FR-7 · 8 BFF-REQ-008-04 · FR-18 BFF-REQ-008-05 · FR-1~3 BFF-REQ-008-06 · FR-12 BFF-REQ-008-07. FR-11은 BFF-REQ-036-02, FR-21(목표 진행률)은 저축 API로 바뀜
- **2026-11-12**: 종목 뉴스의 서버 경로를 측정 태그가 붙는 경로로 바꿈
- **2026-11-06**: `GET /api/app/onboarding/status` 은퇴 (`BFF-REQ-046` FR-6)
- **2026-10-30**: 검색, 409 `TRACKED_ASSET_LIMIT`, 차트 `week` 추가
- **2026-10-28**: 알림 계약 구현
- **2026-09-22**: 닫은 경로 410
- **2026-09-21**: 검색, 북마크, 추적 상한 추가. 알림 1종 (`ADR-002`)
- **2026-09-18**: 관심 종목, 뉴스, 보유 요약, 초대 구현
