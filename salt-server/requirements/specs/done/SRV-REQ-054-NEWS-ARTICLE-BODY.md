---
id: SRV-REQ-054
feature: F016
area: backend
kind: API
title: "뉴스 > 기사 본문 API 정의 · 연동"
priority: medium
labels: [API 정의, API 연동, 뉴스]
created: 2026-11-09
revised: 2026-12-03
source: 사용자 2026-11-09 "상세 모달에 뉴스 기사 렌더링" · "국내도 똑같에" · ADR-009 개정
---

## Summary

기사 본문 경로 둘(코인 · 국내 시황)과 그 서버 동작을 정의한다. 원장에 본문이 없어(국내는 KIS 시황 제목만, 코인 RSS `content` 는 41~136자 조각이고 86% 가 중계 주소 — 2026-11-09 실측) 제목으로 포털 뉴스 검색을 해 같은 기사를 고르고, 그 기사 페이지에서 본문 문단(글자만)을 뽑아 캐시한다.

모달을 처음 열 때 한 번 받는다. 서비스는 `market`(S5 — Express `news` · `market` 컨텍스트, `msa-services.md` §2), 테이블 주인은 `news`(`DB-REQ-042`), BFF 계약은 새 경로 둘(`BFF-REQ-053`)이다.

## API Specs

### 코인 기사 본문

- 코인 기사 한 건의 본문 문단을 준다. 로그인 사용자 · uuid.

```
GET /api/news/:id/body
```

#### Path Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | uuid | O | 기사 id |

### 국내 시황 본문

- 국내 시황 제목 한 건의 본문 문단을 준다. 그 종목에 걸린 제목만 받는다. 공시는 검색 없이 `not_found`.

```
GET /api/market/kr/:code/news/:serial/body
```

#### Path Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `code` | string | O | 종목 코드 |
| `serial` | string | O | 원천 일련번호. 남의 일련번호 · 형식 오류는 404 |

### Response — 200

```json
{ "status": "ok", "paragraphs": ["…"], "originalUrl": "https://…", "fetchedAt": "2026-11-09T00:00:00.000Z" }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` | `ok` \| `not_found` \| `failed` | 결과 |
| `paragraphs` | string[] | 글자만(태그 0) |
| `originalUrl` | string | 원문 주소. http(s) 만(`javascript:` 0) |
| `fetchedAt` | string | 받은 시각 |

### Error

| 코드 | 경우 |
|---|---|
| 503 `NEWS_BODY_UNAVAILABLE` | `NAVER_CLIENT_ID` · `NAVER_CLIENT_SECRET` 이 없을 때(캐시가 있으면 그것을 준다). 국내는 원천 없음도 503 |
| 404 | 국내 경로의 남의 일련번호 · 형식 오류 |

## API Integration

### 1. 요청 조건 (FR-5 · FR-7)

| 항목 | 내용 |
|---|---|
| 호출 시점 | 모달을 처음 열 때 한 번 |
| 키 | 선택. 없으면 503 `NEWS_BODY_UNAVAILABLE`. 키 · 원문 응답 로그 0 |
| 소유자 판정 | 국내 경로에 없다(`ADR-011`) |
| 실패 로그 | 경고 한 줄(키 · 코드 · 상태 · 짧은 메시지) |
| 최악 시간 | 검색 4초(두 번이면 8) + 페이지 8초 = 최대 16초 |

### 2. 같은 기사 판정 (FR-1)

| 항목 | 규칙 |
|---|---|
| 기본 | 제목 글자 두 개 묶음 겹침(Dice) ≥ 0.8 · 게시 시각 차 ≤ 2일 |
| 줄인 제목 | 짧은 쪽 12자 이상이 긴 쪽에 그대로 · 30분 안 |
| 같게 보는 것 | 매체 꼬리(` - 매체`) · `[머리말]` · 문장부호 |
| 못 넘으면 | `not_found` — 비슷한 남의 기사를 붙이지 않는다 |
| 긴 제목 | 전체 제목으로 못 찾으면 앞 낱말 다섯으로 한 번 더 검색한다(포털이 긴 제목에 0건을 줄 때가 있다) |

### 3. 문단 뽑기 (FR-2)

- 포털이 품은 기사는 본문 칸(`#dic_area`), 언론사 원문은 읽기 모드(Readability)로 뽑는다.
- 사진 · 사진 설명 · 스크립트는 빼고 블록 · `<br>` 경계로 줄을 나눈다.
- EUC-KR 등 문자셋은 머리 · 메타로 정한다.

### 4. 정리 (FR-3)

- 저작권 · 기자 메일 · 구독 · 면책 · 해시태그 · 사진 설명 · 화면 안내 꼬리는 버린다.
- 문장으로 끝나지 않는 12자 미만 조각을 버린다.
- 관련/주요 기사 목록 머리에서 멈춘다. 제목 되풀이 줄을 버린다.
- 상한은 20,000자 · 80문단이다.
- 매체가 가린 기자 메일 줄(`[email protected] … 기자`)도 버린다.

### 5. 캐시 (FR-4)

| 상태 | 수명 |
|---|---|
| 찾음 | 영구 |
| 못 찾음 | 3시간 뒤 다시 |
| 실패 | 30분 뒤 다시 |

- 표는 `news_article_body` 다. 뽑기 판(`BODY_EXTRACTOR_VERSION`)이 바뀌면 찾음도 다시 받는다.
- 같은 키 동시 호출은 검색 1회다.

### 6. 안전 (FR-6)

- 받는 페이지는 공인 주소만(DNS 를 푼 실제 주소로). 리다이렉트마다 다시 검사한다(숫자 주소는 DNS 조회를 건너뛰므로 따로).
- http(s) · 8초 · 3MB · 리다이렉트 3.
- 원문 주소는 http(s) 만. 문단은 글자만(태그 0).

### 7. AI 입력 0 (FR-8)

- 본문은 화면 경로에만 쓴다. 해설 · 코치 · 한 줄 요약(F016 단계 D)이 이 표를 읽지 않는다(`ADR-009` 개정 · 포털 API 약관). 읽는 곳 0 — grep 으로 확인한다.

### 8. 배치

| 위치 | 내용 |
|---|---|
| `news/domain/__tests__/articleBody.test.ts` | 판정 · 정리 · 캐시 수명 허용/거절 표 |
| `news/application/__tests__/articleBody.test.ts` | 유스케이스 — 캐시 · 못 찾음 · 실패 · 동시 1회 · 키 없음 503 · 옛 판 다시 |
| `news/infrastructure/__tests__/articlePage.test.ts` | SSRF 경계 표 · 문자셋 · 포털 본문 칸 실측 모양 |
| `krMoveSources.test.ts` | 국내 경로 — 남의 일련번호 · 형식 오류 · 공시 검색 0 · 원천 없음 503 |
| `ddd-infrastructure.md` §6 | 외부 클라이언트 표에 행 |

### 9. 연결된 문서

BFF `BFF-REQ-053`(새 경로 둘) · 프론트 `FE-REQ-068` · DB `DB-REQ-042` · `ADR-009` 개정

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: FR-1~8 모두 done(2026-11-09)
  - 확인(수용 기준): 판정 · 정리 · 캐시 수명 허용/거절 표 · 유스케이스 · SSRF 경계 표 · 국내 경로 비소유자 404 · 공시 검색 0 · 원천 없음 503 · 실데이터 코인 21/25 · 국내 13/25(못 찾음 12 중 9 자동 생성 시황)
  - 이전 값: FR-5 국내 경로는 소유자 전용이었다(2026-11-10 `ADR-011` 로 판정 걷음, 아래 항목)
- **2026-12-02**: 파일만 걸침(`SRV-REQ-072` 코인 기사 종목 태그 · 매체 RSS 제목) — `news/application/api` — 의존 `coinNames` · 저장 경로 셋에 `TagCoinArticles`. 사람용 본문 경로 무변경
- **2026-11-18**: F006 포지션 1단계 짝(`feat/f006-position-overview`) — 이 REQ 머리의 `salt-server/src/news/application/api/index.ts` 에 공개 API `sentimentCounts`(종목별 감성 기사 수 · 부정 수)를 더했다. 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — 짝(공유 파일 `news/application/api/index.ts`) — `collectDartEarnings` · `refetchDartBodies` 조립
- **2026-11-16**: `news` 조립에 `gap` 의존 · `refillNewsGap` 유스케이스(`SRV-REQ-057` FR-8 뉴스 잠든 날 메우기) — 본문 경로 무변경 · 본문은 여전히 AI 입력 0
- **2026-11-14**: 규칙 판 7 → 8 — 매체가 가린 기자 메일 줄(`[email protected] … 기자`) 버림 · 국내 제목 1건 다시 찾아 확인. 공인 주소 에이전트를 `publicAgents()` 로 꺼내 AI 경로(`SRV-REQ-058`)와 같이 씀
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-server/src/market/presentation/krStock.routes.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
- **2026-11-10**: `news` 공개 API 에 `searchArticleTitles` · `symbolTagLists`(검색 모달 `SRV-REQ-055` `dd0bbdcc`) — 본문 경로 무변경 · 본문은 여전히 AI 입력 0
- **2026-11-09**: 확인 2회차 — 결함 다섯: 리다이렉트 숫자 사설 주소 통과(SSRF) · 원문 `javascript:` 주소 · 짧은 본문 문장 손실("구독자가" 등) · 긴 제목 검색 0건 · 줄인 제목 판정 실패 · 실패 이유 로그 0. 규칙 판 3 → 7
- **2026-11-09**: 신규 · done — FR-1~8. 실측 뒤 뽑기 규칙 판 3(포털 본문 칸이 글자를 직접 품음 · 언론사 관련 기사 목록 · 꼬리 줄)
