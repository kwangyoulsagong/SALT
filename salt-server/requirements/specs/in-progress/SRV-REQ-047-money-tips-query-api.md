---
id: SRV-REQ-047
feature: F014
area: server
kind: API
title: "금융 팁 > 글 조회 API 정의"
priority: medium
labels: [API 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

공개 금융 팁 글의 목록과 상세 API를 정의한다.

글은 공적 제도 설명이며 인증 없이 읽는다. 공개 설정 `CONTENT_PUBLIC`이 꺼져 있으면(기본) 목록은 비고 글은 404다.

---

## API Specs

### GET /api/content/tips

#### Response — 200

```json
{ "data": { "public": false, "tips": [] } }
```

| 필드 | 설명 |
|---|---|
| `public` | 공개 여부 |
| `tips[]` | `slug`, `title`, `summary`, `status`(`published`, `needs_check`), `noindex`, `meta` |
| `meta` | `sourceUrl`, `sourceName`, `writtenOn`, `reviewedOn`, `baseYear`, `validUntil` |

### GET /api/content/tips/{slug}

#### Path Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `slug` | string | O | 글 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| 목록 필드 | 위와 같다 |
| `body[]` | `type`(`heading`, `paragraph`, `bullets`), `text`, `items`. HTML 없음 |
| `revisions[]` | `revisedAt`, `summary`, `changes[]`(`op`: `removed`, `added`, `text`). 최근 먼저 |
| `quiz` | `question`, `choices[]`. 정답은 없다. 퀴즈가 없으면 `null` |
| `myNumbers` | 내 숫자로 다시 읽기가 있는 글인지 |

#### Error

| 코드 | 경우 |
|---|---|
| 404 | 없는 글, 공개 꺼짐 |

---

## API Integration

### 1. 요청 조건

- 인증 없이 부른다. 응답에 사용자 데이터가 없다.

### 2. 응답 → 화면 매핑

| 값 | 규칙 |
|---|---|
| 유효기한 | 당일까지 유효, 다음 날 `needs_check`와 `noindex: true` |
| `changes` | 첫 판과 줄 기록이 없던 이력은 `null`, 상태만 바뀐 판은 `[]` |
| 줄 비교 | 제목, 요약, 기준 연도, 유효기한, 본문 문장. 출처, 날짜 정보, 퀴즈는 비교하지 않는다 |

### 3. 조회 동작

- 유효기한 점검은 매시 15분(한국 시간)에 돌며, 다시 돌아도 결과가 같다. 변경 이력을 남긴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2, FR-7 이 파일 · FR-1, FR-5 `SRV-REQ-206` · FR-3 `SRV-REQ-207` · FR-4 `SRV-REQ-208` · FR-8 `SRV-REQ-209` · FR-6 `SRV-REQ-210` · 범위 밖 FR-9(홈 카드, `BFF-REQ-046`, `FEATURE-015` FR-2)
  - 관련: `BFF-REQ-049`, `DB-REQ-039`, `FE-REQ-058`, `SRV-REQ-049`
- **2026-11-12**: 서버 S3c 내 데이터 짝
- **2026-11-05**: 금융 팁 S2d 확인 2회차 / 금융 팁 S2d / 금융 팁 S2b / 금융 팁 S2a
- **2026-10-30**: 신규(to-do)
