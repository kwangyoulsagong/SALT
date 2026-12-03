---
id: SRV-REQ-055
feature: F000
area: backend
kind: API
title: "투자 > 검색 모달 > 결과 묶음 조회 API 정의"
priority: medium
labels: [API 정의, 투자]
created: 2026-11-10
revised: 2026-12-03
source: "`FE-REQ-066` FR-8(2단계 포함) · 곁 칸 · 업종 이동"
---

## Summary

검색 모달에서 업종, 지수, 뉴스 결과를 한 번에 주는 API를 정의한다.

검색어에 맞는 업종 5개, 시장 지수, 일주일 안의 뉴스 6건을 주며, 로그인한 사람과 게스트가 모두 부를 수 있다.

---

## API Specs

### GET /api/investment/search/groups

- 사람과 게스트 토큰 모두 허용한다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `q` | string | X | 30자 이하. 비면 셋 다 빈 배열 |

#### Response — 200

```json
{
  "success": true,
  "message": "success",
  "data": { "sectors": [], "indices": [], "news": [] }
}
```

| 필드 | 설명 |
|---|---|
| `sectors[]` | `code`, `name`, `changeRate`, `asOf`. 등락률 높은 순 5 |
| `indices[]` | `code`, `name`, `value`, `changeRate`, `asOf`. 코스피, 코스닥, 코스피 200 |
| `news[]` | `id`, `market`(`kr`, `crypto`), `kind`(`news`, `disclosure`, `null`), `title`, `source`, `publishedAt`, `url`, `summary`, `imageUrl`, `related[]`. 최신 6 |
| `news[].related[]` | `assetType`, `symbol`, `name`, `changeRate` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `q`가 30자 초과 |
| 401 | 토큰 없음 |

---

## API Integration

### 1. 요청 조건

- 검색어는 로그에 남기지 않는다.

### 2. 응답 → 화면 매핑

| 값 | 규칙 |
|---|---|
| 업종 | 이름 부분 일치(공백과 가운뎃점 무시). 가장 늦은 거래일 값만 |
| 지수 | 이름과 별칭(`KOSPI`, `종합`, `KOSDAQ`, `KOSPI200`, `KOSPI 200`, `코스피200`). 시세가 있는 것만 |
| 뉴스 | 7일 안 제목 부분 일치. 국내 시황과 공시(광고성 제외), 코인 기사 |
| 국내 뉴스 | `url`, `summary`, `imageUrl`은 `null` |
| 코인 태그 | 시세 표에 있는 코인만 `related`에 담는다 |

### 3. 조회 동작

- 요청당 읽기는 업종, 지수, 국내 제목, 코인 제목, 코인 태그 이름이다. 묶음 응답은 10ms다.
- 국내 시세 키가 꺼져 있으면 국내 결과는 빈다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 빈 검색어 | `sectors`, `indices`, `news` 모두 빈 배열. DB를 읽지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-4, FR-5 이 파일 · FR-2 `SRV-REQ-055-02` · FR-3 `SRV-REQ-055-03` · FR-6 은 각 파일 조회 동작 · 화면 `FE-REQ-066` FR-8
  - 관련: `ADR-011`, `BFF-REQ-054`, `DB-REQ-041`, `SRV-REQ-051`, `SRV-REQ-058`, `SRV-REQ-067`, `SRV-REQ-072`
- **2026-12-02**: 코인 판단 입력 셋 짝 / 파일만 걸침
- **2026-11-18**: F006 포지션 1단계 짝
- **2026-11-17**: F008 슬라이스 24 2단계 확인 3회차 / F008 슬라이스 24 2단계 확인 2회차(실토큰 · 실회차, `feat/f008-slice24-s2-earnings-window`) / F008 슬라이스 24 2단계
- **2026-11-14**: `news/domain/ports.ts` 에 AI 경로 포트 더함
- **2026-11-10**: F018 로그인 없이 시세 보기 / 신규 · done
