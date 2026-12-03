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

코인 기사와 국내 기사의 본문을 같은 모양으로 주는 API를 정의한다.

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

- 두 API는 같은 방식으로 응답을 만든다.
- 최대 **20초**까지 기다린다. 서버가 검색에 4초, 못 찾으면 한 번 더 4초, 기사 페이지에 8초를 써서 가장 오래 걸리면 16초다. 결과와 실패를 서버가 저장하므로 BFF는 따로 저장하거나 다시 시도하지 않는다. (FR-2)

### 2. Empty / Error (FR-3)

| 상태 | 결과 |
|---|---|
| 4xx | 그대로 |
| 503(키 없음 · 국내 꺼짐) · 5xx · 시간 초과 · 계약 깨짐 · 서버 `failed` | `unavailable` |
| 빈 문단 | `not_found` |
| 원문 주소가 http(s)가 아님 | `originalUrl: null` |

### 3. 검증

- 실제 서버에서 코인과 국내 본문, 로그인 안 함 401, 형식 오류 400, 없는 기사 404를 확인했다.

## Changelog

- 구현: `app-article-body.service` · `toArticleBodyVM`, 시험 `services/__tests__/article-body.test.ts`
- **2026-12-03**: 새 스펙 형식으로 다시 씀
- **2026-11-10**: F018(`ADR-011`, `requirements/specs/done/F018-public-market-guest-slice.md`) — `bff/src/services/app-article-body.service.ts` 의 "국내 소유자 전용" 주석 · Swagger 정정
- **2026-11-09**: 확인 2회차 — 예산 15 → 20초(두 번째 검색 뒤 첫 조회가 잘림) · 원문 주소 http(s) 만
- **2026-11-09**: 신규 · done
