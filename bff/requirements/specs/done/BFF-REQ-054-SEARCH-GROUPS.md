---
id: BFF-REQ-054
feature: F000
area: bff
kind: API
title: "공통 > 검색 > 결과 묶음 API 정의 · 연동"
priority: medium
labels: [API 정의, API 연동, 공통]
created: 2026-11-10
revised: 2026-12-03
source: "`FE-REQ-066` FR-8 · 서버 `SRV-REQ-055`"
---

## Summary

검색 창의 결과 묶음 API를 정의한다.

검색어에 맞는 업종, 지수, 뉴스를 돌려준다. 순위, 줄 수, 기간은 서버가 정하고 BFF는 다시 자르거나 정렬하지 않는다.

---

## API Specs

### GET /api/app/search/groups

- 검색어의 업종, 지수, 뉴스를 돌려준다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `q` | string | 아니오 | 30자 이하 |

#### Response — 200

```json
{ "success": true, "data": { "sectors": [{ "code": "0013", "name": "전기전자", "changeRate": 1.4, "asOf": "2026-12-03T06:30:00.000Z" }], "indices": [], "news": [] } }
```

| 필드 | 설명 |
|---|---|
| `sectors[]` | `code` · `name` · `changeRate` · `asOf` |
| `indices[]` | `code` · `name` · `value` · `changeRate` · `asOf` |
| `news[]` | `id` · `market`(`kr` · `crypto`) · `kind`(`news` · `disclosure` · `null`) · `title` · `source` · `publishedAt` · `url` · `summary` · `imageUrl` · `related[]{assetType, symbol, name, changeRate}` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `q`가 30자 초과 |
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
| 모르는 값 | `null` |
| 원문이나 이미지 주소가 http(s)가 아님 | `null` |

- 검색어는 로그에서 가린다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 중 결과 묶음 이 파일 · 뜨는 업종 BFF-REQ-054-02 · 곁 영역 BFF-REQ-054-03
- **2026-11-10**: 로그인 없이 보기(`ADR-011`)에 맞춰 사람과 게스트 모두 사용
- **2026-11-10**: 신규, done (`1110aa9b`)
