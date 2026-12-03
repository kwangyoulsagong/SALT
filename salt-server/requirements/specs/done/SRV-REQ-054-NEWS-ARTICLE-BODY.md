---
id: SRV-REQ-054
feature: F016
area: backend
kind: API
title: "뉴스 > 코인 기사 본문 API 정의"
priority: medium
labels: [API 정의, API 연동, 뉴스]
created: 2026-11-09
revised: 2026-12-03
source: "ADR-009 개정"
---

## Summary

코인 기사 한 건의 본문 문단을 주는 API를 정의한다.

모달을 처음 열 때 한 번 부르고, 글자만 담은 문단 목록과 원문 주소를 받는다(BFF-REQ-053).

---

## API Specs

### GET /api/news/:id/body

- 로그인 사용자와 게스트 모두 읽는다.

#### Path Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | uuid | O | 기사 id |

#### Response — 200

```json
{ "status": "ok", "paragraphs": ["…"], "originalUrl": "https://…", "fetchedAt": "2026-11-09T00:00:00.000Z" }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` | `ok` \| `not_found` \| `failed` | 결과 |
| `paragraphs` | string[] | 태그 없는 글자 |
| `originalUrl` | string | `http(s)` 원문 주소 |
| `fetchedAt` | string | 받은 시각 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `id` 가 uuid 가 아니다 |
| 503 `NEWS_BODY_UNAVAILABLE` | 포털 검색 키가 없다. 캐시가 있으면 캐시를 준다 |

---

## API Integration

### 1. 요청 조건

- 모달을 처음 열 때 한 번.
- 최악 16초. 검색 4초(두 번이면 8초)와 페이지 8초다.

### 2. 조회 동작

- 본문을 찾고 뽑는 동작은 SRV-REQ-054-03 이다.

### 3. 검증

- 실데이터: 코인 25건 중 21건을 찾았다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5, FR-7 이 파일. 국내 경로 SRV-REQ-054-02. FR-1~4, FR-6, FR-8 SRV-REQ-054-03
- **2026-11-14**: 가린 기자 메일 줄 버리기(추출 판 8)
- **2026-11-10**: 국내 경로의 소유자 판정 걷기(`ADR-011`)
- **2026-11-09**: 신규, 구현. SSRF, `javascript:` 주소 등 결함 수정(`ADR-009` 개정, `DB-REQ-042`)
