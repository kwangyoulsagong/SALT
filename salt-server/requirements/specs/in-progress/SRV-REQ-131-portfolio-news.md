---
id: SRV-REQ-131
split_from: SRV-REQ-009
feature: F000
area: srv
kind: API
title: "투자 > 포트폴리오 요약과 뉴스 API 정의"
priority: high
labels: [API 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

포트폴리오 요약과 뉴스, 북마크 API의 계약을 정의한다.

뉴스는 실제 기사만 주고 없으면 빈 목록을 준다.

---

## API Specs

### GET /api/portfolio/summary

#### Response — 200

| 필드 | 설명 |
|---|---|
| `items[]` | 자산 |
| `totalKrw` | 원화 합산 |
| `fxRateUsed`, `fxBasisCode` | 지금은 항상 null |

### GET /api/news

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | X | 종목 |
| `source` | string | X | 원천 |
| `page`, `limit` | int | X | |
| `search` | string | X | |
| `language` | `ko` \| `en` \| `all` | X | 모르는 값은 전체 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| 항목 | `sentiment`, `symbols`. 로그인했으면 `isBookmarked` |

- `/api/news/trending`, `/api/news/bookmarks`, `/api/market-intelligence/:symbol/news` 도 같은 항목을 준다.

### POST /api/news/bookmark

| Request Body | `{ newsId }` |
|---|---|

- 200. 이미 있으면 `Already bookmarked` 로 같은 결과다.

### DELETE /api/news/bookmark/:newsId

#### Error

| 코드 | 경우 |
|---|---|
| 404 | 북마크가 없다 |

---

## API Integration

### 1. 요청 조건

- 북마크는 로그인이 필요하다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-14, 15, 34, 35 이 파일
