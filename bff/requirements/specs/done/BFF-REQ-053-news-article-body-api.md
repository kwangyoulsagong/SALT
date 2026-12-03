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
source: salt-server/requirements/specs/done/SRV-REQ-054-coin-news-article-body-api.md
---

## Summary

코인 기사와 국내 시황 기사의 본문을 읽는 API를 정의한다.

기사 모달을 열 때 한 번 부른다. 본문 문단 목록과 원문 링크를 받고, 없으면 `not_found`, 못 읽으면 `unavailable`이다.

---

## API Specs

### GET /api/app/news/:id/body

- 코인 기사 본문을 읽는다. 로그인이 필요하다.

**Path Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | uuid | 예 | 기사 id |

**Response — 200**

```json
{ "success": true, "data": { "status": "ok", "paragraphs": ["첫 문단"], "originalUrl": "https://example.com/a" } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` | `ok` \| `not_found` \| `unavailable` | 결과 |
| `paragraphs` | string[] | `ok`일 때만 |
| `originalUrl` | string \| null | `http` · `https` 주소만 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | uuid 형식이 아님 |
| 401 | 토큰 없음 |

### GET /api/app/market/kr/:code/news/:serial/body

- 국내 시황 기사 본문을 읽는다. 응답은 코인과 같다. 읽는 사람 판정은 서버가 한다(사람, 게스트).

**Path Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `code` | string | 예 | 영문 대문자와 숫자 6자리 |
| `serial` | string | 예 | 원천 기사 번호 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 종목 코드나 기사 번호 형식이 아님 |

---

## API Integration

### 1. 요청 조건

- 최대 20초까지 기다린다. 서버가 검색에 4초, 못 찾으면 한 번 더 4초, 기사 페이지에 8초를 써서 가장 오래 걸리면 16초다.

### 2. 응답 → 화면 매핑

| 서버 | 결과 |
|---|---|
| `not_found` | `not_found` |
| `failed` | `unavailable` |
| 빈 문단 | `not_found` |
| `http(s)`가 아닌 원문 주소 | `originalUrl: null` |

### 3. 조회 동작

- 저장하거나 다시 시도하지 않는다. 결과와 실패는 서버가 저장한다.
- 화면이 연결을 끊으면 서버 요청도 끊는다.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 4xx | 그대로 |
| 503(키 없음, 국내 꺼짐), 그 밖의 5xx, 시간 초과, 모양이 틀림 | 200 `unavailable` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 뉴스 상세 모달 | 본문 문단과 원문 링크 |

### 6. 검증

- 실제 서버에서 코인과 국내 본문, 로그인 안 함 401, 형식 오류 400, 없는 기사를 확인했다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 이 파일
- **2026-11-10**: F018로 국내 본문 주석 정정(`ADR-011`)
- **2026-11-09**: 신규, done. 대기 15초에서 20초로 늘리고 원문 주소를 `http(s)`로 제한. 관련: `SRV-REQ-054`
