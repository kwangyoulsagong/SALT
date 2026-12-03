---
id: BFF-REQ-097
split_from: BFF-REQ-008
feature: F000
area: bff
kind: API
title: "공통 > 종목 뉴스 > 목록 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 뉴스 목록 API를 정의한다.

종목 하나의 최근 뉴스를 로그인 없이 내려준다. 기사 본문은 담지 않는다.

---

## API Specs

### GET /api/app/news

- 종목 뉴스를 돌려준다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 대문자로 바꿔 쓴다 |
| `limit` | number | 아니오 | 기본 5, 1~20으로 맞춘다 |

#### Response — 200

```json
{ "items": [{ "id": "...", "title": "...", "summary": null, "imageUrl": null, "source": "...", "url": "https://...", "publishedAt": "2026-12-03T01:00:00.000Z", "tag": null }] }
```

| 필드 | 설명 |
|---|---|
| `summary` · `imageUrl` | 없으면 `null`. 대체 이미지 주소를 넣지 않는다 |
| `viewCount` | 서버가 줄 때만 |
| `tag` | 측정 태그. 없으면 `null` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `symbol`이 없거나 `limit`이 숫자가 아니다 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요 없다. 같은 화면의 차트와 심리도 공개다.
- 서버 `GET /market-intelligence/:symbol/news?limit=`를 부른다.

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
