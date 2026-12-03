---
id: BFF-REQ-053
feature: F016
area: bff
kind: API
title: "뉴스 > 기사 본문 API 정의 · 연동"
priority: medium
labels: [API 정의, API 연동, 뉴스]
created: 2026-11-09
revised: 2026-12-03
source: salt-server/requirements/specs/done/SRV-REQ-054-NEWS-ARTICLE-BODY.md
---

## Summary

코인 · 국내 기사 본문을 한 뷰모델로 주는 경로를 정의한다.

숫자 계산은 없고 문단을 그대로 전달한다.

## API Specs

### 코인 기사 본문 (FR-1)

```
GET /api/app/news/:id/body
```

- 로그인 필요. uuid가 아니면 400.

### 국내 기사 본문 (FR-1)

```
GET /api/app/market/kr/:code/news/:serial/body
```

- 형식이 아니면 400. 읽는 사람 판정은 서버(사람 · 게스트).

#### Response — 200

`{ status: "ok", paragraphs, originalUrl }` \| `{ status: "not_found" }` \| `{ status: "unavailable" }`

## API Integration

### 1. 요청 조건

- 두 경로가 `app-article-body.service`와 `toArticleBodyVM`을 같이 쓴다.
- 예산 **20초**(첫 조회 = 서버 검색 4s, 못 찾으면 한 번 더 4s + 페이지 8s = 최악 16s). 캐시 0(서버가 캐시) · 재시도 0(서버가 실패를 캐시). (FR-2)

### 2. Empty / Error (FR-3)

| 상태 | 결과 |
|---|---|
| 4xx | 그대로 |
| 503(키 없음 · 국내 꺼짐) · 5xx · 시간 초과 · 계약 깨짐 · 서버 `failed` | `unavailable` |
| 빈 문단 | `not_found` |
| 원문 주소가 http(s)가 아님 | `originalUrl: null` |

### 3. 검증

- `services/__tests__/article-body.test.ts`. 실서버: 코인 · 국내 문단, 비로그인 401, 형식 400, 없는 기사 404.

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
- **2026-11-10**: F018(`ADR-011`, `requirements/specs/done/F018-public-market-guest-slice.md`) — `bff/src/services/app-article-body.service.ts` 의 "국내 소유자 전용" 주석 · Swagger 정정
- **2026-11-09**: 확인 2회차 — 예산 15 → 20초(두 번째 검색 뒤 첫 조회가 잘림) · 원문 주소 http(s) 만
- **2026-11-09**: 신규 · done
