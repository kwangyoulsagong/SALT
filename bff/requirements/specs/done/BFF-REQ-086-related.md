---
id: BFF-REQ-086
split_from: BFF-REQ-054
feature: F000
area: bff
kind: API
title: "공통 > 검색 > 관련 종목 API 정의 · 연동"
priority: medium
labels: [API 정의, API 연동, 공통]
created: 2026-11-10
revised: 2026-12-03
source: "`FE-REQ-066` FR-8 · 서버 `SRV-REQ-055`"
---

## Summary

검색 창 옆 영역의 관련 종목 API를 정의한다.

고른 종목이나 업종 하나에 대한 관련 종목 목록을 돌려준다.

---

## API Specs

### GET /api/app/search/related

- 관련 종목을 돌려준다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `assetType` | string | 조건 | `crypto` · `kr_stock`. `symbol`과 함께 |
| `symbol` | string | 조건 | 국내는 6자리 코드, 코인은 1~15자 |
| `sector` | string | 조건 | 네 자리 업종 코드. 종목과 함께 보낼 수 없다 |

#### Response — 200

```json
{ "success": true, "data": { "basis": "none", "sector": null, "items": [] } }
```

| 필드 | 설명 |
|---|---|
| `basis` | `sector` · `co_tagged` · `none` |
| `sector` | `code` · `name` · `changeRate` 또는 `null` |
| `items[]` | `assetType` · `symbol` · `name` · `logoUrl` · `currentPrice` · `changeRate` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 종목과 업종을 함께 보냈거나 둘 다 없거나 형식이 틀림 |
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
| 줄이 없음 | `basis: "none"` |
| 이름 없음 | 종목 코드를 이름으로 쓴다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 이 파일
- **2026-11-10**: 로그인 없이 보기(`ADR-011`)에 맞춰 사람과 게스트 모두 사용
- **2026-11-10**: 신규, done (`1110aa9b`)
