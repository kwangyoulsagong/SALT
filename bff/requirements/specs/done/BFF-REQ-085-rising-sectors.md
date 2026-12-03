---
id: BFF-REQ-085
split_from: BFF-REQ-054
feature: F000
area: bff
kind: API
title: "공통 > 검색 > 지금 뜨는 업종 API 정의 · 연동"
priority: medium
labels: [API 정의, API 연동, 공통]
created: 2026-11-10
revised: 2026-12-03
source: "`FE-REQ-066` FR-8 · 서버 `SRV-REQ-055`"
---

## Summary

검색 창의 지금 뜨는 업종 API를 정의한다.

서버가 정한 순서의 업종 목록과 기준 시각을 돌려준다.

---

## API Specs

### GET /api/app/search/rising-sectors

- 뜨는 업종을 돌려준다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `limit` | integer | 아니오 | 1~20, 기본 5 |

#### Response — 200

```json
{ "success": true, "data": { "asOf": "2026-12-03T06:30:00.000Z", "items": [] } }
```

| 필드 | 설명 |
|---|---|
| `asOf` | 없으면 `null` |
| `items[]` | `code` · `name` · `changeRate` · `asOf` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `limit`이 범위 밖 |
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

- 토큰이 있어야 한다(사람과 게스트).
- 400ms까지 기다리고 한 번 다시 시도한다. 화면을 떠나면 서버 요청을 끊는다.
- 캐시하지 않는다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 필수 값이 빠진 줄 | 버린다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 이 파일
- **2026-11-10**: 로그인 없이 보기(`ADR-011`)에 맞춰 사람과 게스트 모두 사용
- **2026-11-10**: 신규, done (`1110aa9b`)
