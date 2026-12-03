---
id: SRV-REQ-055
feature: F000
area: backend
kind: API
title: "검색 > 모달 업종 · 지수 · 뉴스 묶음 · 곁 칸 API 정의 · 연동"
priority: medium
labels: [API 정의, API 연동, 검색]
created: 2026-11-10
revised: 2026-12-03
source: "`FE-REQ-066` FR-8(사용자 결정 D4 2026-11-09 — 2단계 포함) · 곁 칸 · 업종 이동 결정(사용자 2026-11-10)"
---

## Summary

검색 모달(`FE-REQ-066`) 2단계의 서버 경로 셋을 정의한다. 결과 묶음(업종 · 지수 · 뉴스) · 지금 뜨는 업종 · 곁 칸(같은 업종 · 함께 태그)이다. 원천은 전부 이미 모으는 것이라 DDL 0 이다: 업종 지수(`kr_sector_index_quote` · `kr_index_name`, `DB-REQ-041`) · 국내 시황 제목(`kr_news_title`) · 코인 기사 태그(`news_articles.symbols`) · 시장 지수(`kr_index_quotes`).

국내 시황 제목은 제목 하나에 종목 하나만 붙어 온다(2026-11-10 실측: 3,059건 중 함께 언급 0, 같은 제목이 여러 종목에 있는 건 자동 시황 목록 45건뿐). 그래서 곁 칸 근거를 국내는 같은 업종, 코인은 같은 기사에 함께 태그로 정했다(사용자).

## API Specs

### 검색 결과 묶음

- 로그인 사용자. 업종 · 지수 · 뉴스를 한 번에 준다.

```
GET /api/investment/search/groups?q=
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `q` | string | O | 검색어. 30자 이하. 비면 셋 다 빈 배열(읽기 0). 검색어 로그 0 |

#### Response — 200

```json
{ "sectors": [], "indices": [], "news": [] }
```

| 필드 | 설명 |
|---|---|
| `sectors` | 이름 부분 일치(공백 · 가운뎃점 무시). 가장 늦은 거래일 값 · 등락률 높은 순 5 |
| `indices` | 코스피 · 코스닥 · 코스피 200 이름 + 별칭(KOSPI · 종합 · KOSPI200 …). 시세 행 있는 것만 |
| `news` | 일주일 안 제목 부분 일치 — 국내 시황 · 공시(광고성 제외) + 코인 기사, 최신 6. 코인 기사 태그는 시세 표에 있는 코인만 관련 종목으로 |

### 지금 뜨는 업종

- 가장 늦은 거래일 값만, 이름 있는 것만, 등락률 높은 순.

```
GET /api/investment/search/rising-sectors?limit=
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `limit` | number | X | 1~20, 기본 5 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `asOf` | 줄 값 중 가장 늦은 시각 |
| `items` | 업종 줄 |

### 곁 칸

- 고른 종목 · 업종의 곁 칸을 준다.

```
GET /api/investment/search/related?assetType=&symbol=
GET /api/investment/search/related?sector=
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `assetType` | string | X | 자산군. 종목과 함께 |
| `symbol` | string | X | 국내 6자리 · 코인 1~15 영숫자(대문자로) |
| `sector` | string | X | 업종 네 자리. 종목 또는 업종 하나만 — 둘 다 · 둘 다 없음은 400 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `basis` | 근거. 원천 없음 = `none` · 빈 목록(지어내지 않는다) |
| `sector` | 업종 |
| `items` | 곁 칸 줄 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 곁 칸에서 종목과 업종을 둘 다 주거나 둘 다 없을 때 · 입력 범위 밖 |

## API Integration

### 1. 요청 조건 (FR-5)

- `q` ≤ 30 · `limit` 1~20 · 곁 칸은 종목 **또는** 업종 하나만. 검색어 로그 0.
- 순위 · 줄 수 · 창은 서버가 정한다(`domain/SearchExtras.ts` — 프론트 상수 금지).

### 2. 응답 → 화면 매핑

| 경로 | 화면 |
|---|---|
| `GET /api/investment/search/groups` | 검색 모달 결과 묶음 |
| `GET /api/investment/search/rising-sectors` | 첫 화면 지금 뜨는 업종 |
| `GET /api/investment/search/related` | 고른 행마다 곁 칸 |

### 3. 조회 동작

| 항목 | 규칙 |
|---|---|
| 곁 칸 — 국내 종목(FR-3) | 같은 지수업종(중분류 먼저 — `krSectorIndexCodeOf`) 유니버스 종목 · 자기 제외 · 등락률 높은 순 3 + 업종 등락률 |
| 곁 칸 — 업종 | 구성 종목 5. 지금 순위에 없는 업종은 `none` |
| 곁 칸 — 코인 | 30일 안 같은 기사에 함께 태그된 코인 3(많이 함께 나온 순, 시세 표에 없는 태그 건너뜀) |
| 소유자 판정(FR-4) | 국내 읽기에 소유자 판정이 없다(`ADR-011`) — 키 꺼짐만 숨긴다. 코인 기사 · 함께 태그는 로그인 모두 |
| 비용(FR-6) | 묶음 요청당 읽기 4(업종 표 · 지수 · 국내 제목 · 코인 제목) + 코인 태그 이름 1. 제목 검색은 `published_at` 인덱스로 창을 먼저 자른다(`EXPLAIN` 0.26ms · 0.08ms). 곁 칸 국내 = 업종 표 · 유니버스 시세 · 업종 매핑 2, 코인 = 태그 목록(상한 300) · 이름 1 |

### 4. Empty / Error

| 상황 | 동작 |
|---|---|
| 빈 검색어 | 셋 다 빈 배열(읽기 0) |
| 업종 분류 없는 종목 | 곁 칸 `none` |
| 원천 없음 | `basis: none` · 빈 목록 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| `domain/SearchExtras.ts` | 순위 · 줄 수 · 창 |
| `news` 공개 API | `searchArticleTitles` · `symbolTagLists` — `market` 의 ACL `SymbolNewsAdapter` 만 부른다 |
| 서비스 위치 | ① `market`(Express `market` · `news` 컨텍스트) ② S5 전 — Express ③ 읽는 표 전부 `market` · `news` 주인, 쓰기 0 · 교차 스키마 조인 0 ④ BFF 계약 새 경로 셋(`BFF-REQ-054`). 투자는 동결이지만 기획된 2단계(D4)다(`msa-services.md` §1) |

### 6. 검증

| 항목 | 기준 |
|---|---|
| 규칙 표 | 이름 일치(가운뎃점 · 공백) · 지수 별칭 순서 · 지난 날 업종 제외 · 함께 태그 셈(`market/application/__tests__/searchExtras.test.ts`) |
| 유스케이스 | 비소유자 · 빈 검색어 읽기 0 · 업종 분류 없는 종목 `none` · 시세 표 밖 태그 건너뜀 |
| DTO | 허용 · 거절 경계(`market/presentation/__tests__/searchDto.test.ts`) |
| 실데이터 | "삼성" 국내 제목 6 · "코스" 지수 둘 · 005930 → 전기·전자 3 · BTC → 이더리움 · 엑스알피 · 테더 · 묶음 10ms |
| Swagger | 세 경로 |

### 7. 연결된 문서

새 경로 셋 — BFF `BFF-REQ-054` · 화면 `FE-REQ-066` FR-8. 기존 `/api/investment/search` 무변경.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: done 2026-11-10 — FR-1~6 `dd0bbdcc`(경로 셋) · `0df7784e`(실호출에서 본 제목 깨짐 — 주인 `SRV-REQ-051`). 검증 `reports/checklists/SRV-REQ-055.md`. FR-1 결과 묶음 · FR-2 지금 뜨는 업종(11-06 에 멈춘 업종 `0027` 이 −7% 로 순위에 끼던 것 방지) · FR-3 곁 칸 · FR-4 소유자 판정 · FR-5 입력 · FR-6 비용
  - 이전 값: FR-4 는 업종 · 지수 · 국내 제목 · 국내 곁 칸을 국내 시세 소유자만(F011) 보게 했다. 비소유자는 빈 값(404 아님 — 첫 화면 · 고른 행마다 부른다). 2026-11-10 `ADR-011` 로 걷었다
  - 확인(수용 기준): 위 검증 표의 테스트 · 실데이터 · Swagger 세 경로 모두 통과
- **2026-12-02**: 코인 판단 입력 셋 짝(`fix/srv-req-067-069-coin-judgment-inputs`) — 이 REQ 머리의 `salt-server/src/market/presentation/investment.controller.ts` 에 내부 시세 반영이 입력 경계 `partitionLivePrices` 를 거침(`SRV-REQ-067`) — 검색 묶음 무변경. 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F010-coin-judgment-inputs-slice.md`
- **2026-12-02**: 파일만 걸침(`SRV-REQ-072` 코인 기사 종목 태그 · 매체 RSS 제목) — `news/domain/ports.ts` `CoinNameSource` 포트 하나
- **2026-11-18**: F006 포지션 1단계 짝(`feat/f006-position-overview`) — 이 REQ 머리의 `salt-server/src/news/domain/ports.ts` 에 Port `sentimentCounts` 선언을 더했다. 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`
- **2026-11-17**: F008 슬라이스 24 2단계 확인 3회차 — 기존 현상 둘 고침(장중 · 재기동 뒤 504, DART 014 재시도)(`feat/f008-slice24-s2-earnings-window`) — 짝(공유 파일 `news/domain/ports.ts`) — `markDisclosureMissing`
- **2026-11-17**: F008 슬라이스 24 2단계 확인 2회차(실토큰 · 실회차, `feat/f008-slice24-s2-earnings-window`) — 짝(공유 파일 `news/domain/ports.ts`) — `dartRefetchedAwaitingExtraction`
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — 짝(공유 파일 `news/domain/ports.ts`) — `DartEarningsStore` · 본문 다시 받기 포트
- **2026-11-14**: `news/domain/ports.ts` 에 AI 경로 포트 더함(`SRV-REQ-058` 2a) — 검색 묶음 포트 무변경
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `bff/src/services/app-search.service.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `salt-server/src/market/application/SearchExtras.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/application/__tests__/searchExtras.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로
  - `salt-server/src/market/presentation/investment.controller.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
- **2026-11-10**: 신규 · done — FR-1~6 `dd0bbdcc`. 곁 칸 근거를 "뉴스 관련주"에서 같은 업종 · 함께 태그로(원천 실측 · 사용자 결정)
