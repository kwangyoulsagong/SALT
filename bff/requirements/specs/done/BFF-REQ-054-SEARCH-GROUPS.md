---
id: BFF-REQ-054
feature: F000
area: bff
kind: API
title: "공통 > 검색 > 결과 묶음 API 정의 · 연동"
priority: medium
created: 2026-11-10
revised: 2026-12-03
source: "`FE-REQ-066` FR-8 · 서버 `SRV-REQ-055`"
---

## Summary

검색 창의 결과 묶음, 지금 뜨는 업종, 옆 영역에 쓰는 API 세 개를 정의한다.

순위, 줄 수, 기간은 서버가 정한다. BFF는 다시 자르거나 정렬하지 않는다.

## API Specs

모두 로그인이 필요하다(게스트 포함). (FR-1 · FR-4)

| API | 응답 | 입력 |
|---|---|---|
| `GET /api/app/search/groups?q=` | `{ sectors, indices, news }` | `q` 30자까지 |
| `GET /api/app/search/rising-sectors?limit=` | `{ asOf, items }` | `limit` 1~20 |
| `GET /api/app/search/related` | `{ basis, sector, items }` | `assetType` + `symbol`, 또는 `sector` 하나 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 입력이 범위 밖이거나 종목과 업종을 함께 줌. 서버를 부르기 전에 거절 |
| 401 | 토큰 없음 |

## API Integration

### 1. 요청 조건 (FR-3)

- 0.4초까지 기다리고 한 번 다시 시도한다. 화면을 떠나면 서버 요청을 끊는다.
- 캐시하지 않는다. 검색어는 로그에서 가린다.

### 2. 응답 → 화면 매핑 (FR-2)

| 상황 | 결과 |
|---|---|
| 형식이 틀린 줄 | 버린다 |
| 모르는 값 | `null` |
| 원문이나 이미지 주소가 http(s)가 아님 | `null` |
| 옆 영역에 줄이 없음 | `basis: "none"` |

## Changelog

- 관련 문서: `SRV-REQ-055` · `FE-REQ-066` FR-8 · `reports/checklists/BFF-REQ-054.md`
- 구현: `services/search-extras.viewmodel.ts` · `app-search.service.ts` · `rest/routes/search.routes.ts` · 커밋 `1110aa9b`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-10**: 신규 · done — FR-1~4 `1110aa9b`
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `bff/src/rest/routes/search.routes.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `bff/src/services/app-search.service.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
