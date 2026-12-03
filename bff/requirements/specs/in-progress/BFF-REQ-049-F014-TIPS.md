---
id: BFF-REQ-049
feature: F014
area: bff
kind: API
title: "금융 팁 > 글 > 목록과 본문 API 정의 · 연동"
priority: medium
labels: [API 정의, API 연동, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-047-F014-CONTENT.md
---

## Summary

금융 팁 목록과 글 API를 정의한다.

로그인 없이 볼 수 있고, 응답에 사용자 정보를 담지 않는다.

---

## API Specs

### GET /api/app/tips

```json
{ "public": true, "tips": [{ "slug": "...", "title": "...", "summary": "...", "status": "...", "noindex": false, "meta": { "sourceUrl": "...", "sourceName": "...", "writtenOn": "...", "reviewedOn": "...", "baseYear": 2026, "validUntil": "..." } }] }
```

### GET /api/app/tips/:slug

- 목록 항목에 아래를 더한다.

| 필드 | 설명 |
|---|---|
| `body[]` | `heading` · `paragraph`(`text`), `bullets`(`items`) |
| `revisions[]` | `revisedAt`, `summary`, `changes[]`(`op`: `removed` · `added`, `text`) 또는 `null` |
| `quiz` | `question`, `choices`. 정답은 없다 |
| `myNumbers` | 내 숫자로 읽기가 되는 글인지 |

#### Error

| 코드 | 경우 |
|---|---|
| 404 | 글이 없다 |
| 429 | 한 IP에서 1분에 120번 초과 |

---

## API Integration

### 1. 요청 조건

- `Cache-Control: public, max-age=60, stale-while-revalidate=600`

### 2. 응답 → 화면 매핑

- 정해진 필드만 옮긴다.
- `noindex`는 서버 값 그대로다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 2 · 5 BFF-REQ-049 · FR-3 · 4 BFF-REQ-049-02 · FR-6 BFF-REQ-049-03 · FR-7 BFF-REQ-049-04
- **2026-11-20**: 금융 팁 화면 옆 영역에서도 때맞춘 팁 사용. 계약 변경 없음
- **2026-11-05**: 목록과 글, 때맞춘 팁, 퀴즈, 내 숫자 API 구현
- 관련 문서: `SRV-REQ-047`, `FE-REQ-060`
