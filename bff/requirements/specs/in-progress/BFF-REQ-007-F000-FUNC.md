---
id: BFF-REQ-007
feature: F000
area: bff
kind: FUNC
title: "공통 > 정리 · 편집 > BFF 조립 기능 정의"
priority: high
labels: [기능 정의, bff, cleanup, notification, news]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

닫는 API, 알림, 뉴스 미리보기, 관심 종목, 종목 검색, 초대 코드 같은 기본 화면의 BFF 동작을 정의한다.

새 계산은 없고 서버 값을 옮긴다. 뉴스 북마크는 아직 만들지 않았다.

## Feature Description

### 닫은 API (FR-1~6)

| 상황 | 결과 |
|---|---|
| 피드, 미션, 포인트, 업적, 대시보드 경로 | 410 `ENDPOINT_DORMANT`, `revivable: true`. 기록은 한 번 |
| 새 API로 바뀐 경로(`/api/goals` 등) | 410 `ENDPOINT_RETIRED`와 대체 경로 |

- 경로 목록은 한 곳에 둔다. 코드는 남긴다.
- 일주일 동안 남은 호출이 없는지 확인하는 일(FR-6)이 남아 있다.

### 홈 (FR-10~15)

- 닫은 API를 부르지 않는다. 홈의 모양은 `BFF-REQ-046`이 정한다.

### 알림 (FR-20~24)

| 항목 | 동작 |
|---|---|
| 종류 | `signal_update`, `goal_reached`, `fixed_cost_increased` |
| 모르는 종류, 문구 코드가 없는 행 | 버린다 |
| 금액 | 항목과 인자에서 지운다 |
| 문구 | 코드만 보낸다 |
| 순서 | 최신순, 20개 |

### 뉴스 미리보기 (FR-30~34 · FR-80~82)

| 항목 | 동작 |
|---|---|
| 담는 값 | 제목, 요약, 이미지, 출처, 발행 시각, 감정, 종목, 측정 태그 |
| 담지 않는 값 | 본문 전체 |
| 뉴스 없음 | 빈 목록. 지어내지 않는다 |
| 이미지 없음 | `null` |
| 모르는 감정 | `null`. 종목이 없으면 빈 목록 |

### 관심 종목 (FR-40~43 · FR-73 · FR-74)

| 상황 | 결과 |
|---|---|
| 현재가 | 서버 값을 쓴다. 비었거나 BFF가 가진 값이 더 새로우면 그 값 |
| 값이 60초보다 오래됨 | `priceStale: true` |
| 추적 종목 상한 초과 | 409 `TRACKED_ASSET_LIMIT`과 `trackedCount` · `trackedLimit` |
| 목록 | `tracked { count, limit }`와 `isHeld`. 신호 값은 싣지 않는다 |

### 종목 검색 (FR-70~72 · FR-75)

- 로그인이 필요하다(게스트는 보유와 관심 여부가 `null`).
- 서버 값을 그대로 옮기고 가격이 없으면 `null`이다. 캐시하지 않는다.
- 검색어는 로그에서 가린다.

### 차트 기간 (FR-50~52)

- `minute` · `day` · `week`만 받는다. 그 밖은 422 `MARKET_CHART_PERIOD_UNSUPPORTED`다.
- 틀린 철자를 BFF가 고쳐 주지 않는다.

### 로그인과 초대 (FR-60~64)

| 항목 | 동작 |
|---|---|
| 회원 가입, 비밀번호 변경, 계정 삭제를 서버로 바로 넘기기 | 없다 |
| 초대 코드 확인 | 로그인 없이, 호출 제한 있음 |
| 초대 코드로 가입 | 실패 403과 `reasonCode` 그대로 |

### 남은 것 (FR-6 · FR-83~86)

- 뉴스 북마크 추가, 해제, 목록. 인증 필수이고 다시 시도하지 않으며 알림에는 넣지 않는다.

### 해당 없음 (FR-62 · FR-90 · FR-91)

- 3단계 온보딩은 없어졌다.
- `/api/goals`는 저축 API(`BFF-REQ-047`)로 바뀌었다.

## Changelog

- 관련 문서: `BFF-REQ-006` · `BFF-REQ-027` · `BFF-REQ-028` · `BFF-REQ-036` · `BFF-REQ-046` · `SRV-REQ-008` FR-86 · `SRV-REQ-009` · `SRV-REQ-048` FR-1 · `FE-REQ-055` FR-4 · `FE-REQ-030` · `FEATURE-015` · `ADR-002` · `checklists/BFF-REQ-007.md`
- 구현: `gone.middleware.ts` · `alerts.viewmodel.ts` · `news.viewmodel.ts` · `asset-search.viewmodel.ts` · `app-watchlist.service.ts` · `chartPeriod.middleware.ts` · `onboarding.routes.ts` · `loggableUrl`
  - 구독 워커가 별도 프로세스라 `priceStale` 은 캐시 적중이 아니라 값의 나이(60초)로 판정
  - 이전: 알림 2종(세금 D-Day) → 1종 → 3종, 차트 기간 4종 → 2종 → 3종, 홈 5블록
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — C절 뷰모델 — `AlertVM.target`(갈 곳 코드) · `AlertsVM.nextPage` · `AlertUnreadVM`. 거르기(종류 · 금액 · 코드 없음)는 그대로. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-13**: F017 v4 1e 짝(`FE-REQ-064` · `BFF-REQ-052`) — `gone.middleware.ts`(머리 주인) `RETIRED_PATHS` 에 코치 칸별 경로 둘(`/scenario` · `/explanation` → `/panel`, 1주). 동작 변경은 그 자리뿐
- **2026-11-12**: F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — 뉴스 프리뷰 뷰모델에 `tag`(측정 태그 — `news-tag.viewmodel`)를 더했다. 카드 칸 판정(전문 끊기 · 플레이스홀더 0)은 그대로
- **2026-11-10**: 검색 모달 2단계(`BFF-REQ-054` · `1110aa9b`) — H절 검색 경로 파일에 묶음 · 뜨는 업종 · 곁 칸 컨트롤러가 같이 산다. `/api/app/search` 무변경
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `bff/src/rest/routes/search.routes.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `bff/src/services/__tests__/asset-search.viewmodel.test.ts` — 검색 `isTracked` · `isHeld` 를 `boolean | null` 로 — 게스트는 null(지어내지 않음)
  - `bff/src/services/asset-search.viewmodel.ts` — 검색 `isTracked` · `isHeld` 를 `boolean | null` 로 — 게스트는 null(지어내지 않음)
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): 알림 뷰모델 — 종류 `signal_update` 하나 → 도메인 종류 셋(goal_reached · fixed_cost_increased). 금액 거르기 그대로
- **2026-11-06**: 서버 S2c 확인 2회차 — 알림 인자 `symbol` 코드 형식 검사(루트 `requirements/reports/checklists/MONEY-S2c-notification.md`)
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): FR-62(온보딩 상태 중계) 은퇴 — `RETIRED_PATHS` 에 `/api/app/onboarding/status` → `/api/app/onboarding`(410) `066ba971`
- **2026-11-03**: S0(`feat/srv-req-043-s0-platform`, 루트 `MONEY-S0-platform-slice.md`) — `app.ts` 에 추적 미들웨어 한 줄(보안 헤더 · CORS 다음, body parser 앞 — `BFF-REQ-045` FR-7). 동면 410 순서 · 404 handler 무변경
- **2026-11-03**: 커밋 대조 — 걸친 파일 `app.ts`: `4bc746f1`(추적 미들웨어 한 줄)
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`3e5e0d42`): 동면 목록 파일(`gone.middleware.ts`)에 은퇴 목록 `RETIRED_PATHS` 를 더했다 — 동면(되살릴 수 있음 · `revivable: true`)과 은퇴(새 계약으로 대체 · `replacement`)를 섞지 않는다. 기존 동면 경로 410 무변경(테스트 그대로 통과)
- **2026-10-30**: H절 구현(`c6f310c5`) — FR-70 `/api/app/search`(`app-search.service` 400ms · 재시도 1회) · FR-71 서버 값 그대로(`asset-search.viewmodel`) · FR-72 가격 없으면 `null` · 캐시 없음 · FR-73 409 두 수(error middleware) · FR-74 관심 목록 `tracked` + 행 `isHeld`. 신규 FR-75 검색어 로그 가림. 접근 로그 `originalUrl`(라우터 아래 요청이 전부 `/` 로 찍히던 기존 결함). 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-30**: F004 슬라이스 19 차트 1주 탭(`a6accc80`) — FR-52 개정 3종: `CHART_PERIODS` 에 `week`(서버와 같은 목록). `assertChartPeriod` 테스트 신설(세 주기 · 값 없음 통과, `month` · `miniute` 422). 기존 `error.middleware` 테스트가 `week` 를 "모르는 주기" 예시로 쓰던 것을 `month` 로. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-29**: 전수 조사 — 홈 조립 현재형 문장 과거형 · FR-52 기간 2종 · 후속 3블록 · 수용 기준 구현 표시
- **2026-10-28**: FR-52 차트 주기 422 가 `code: MARKET_CHART_PERIOD_UNSUPPORTED`(서버와 같은 코드)를 싣는다(`3f38160`)
- **2026-10-28**: C절을 구현했다(FR-20~24, `ed1615f`, 루트 `F000-notification-kind-gate`). `alerts.viewmodel.ts`(순수 함수) — 1종 필터 · 금액 제거 · 코드만 · `createdAt` 내림차순 · 20건. `/api/app/alerts` 반환이 서버 envelope 두 개에서 `{ alerts, unreadCount }` 로 — 프론트 소비처 0건이라 영향 없음(F006 `FE-REQ-030` 알림 화면이 첫 소비처). 서버 경로 변경과 같은 PR(`SRV-REQ-009` FR-12 · 13)
- **2026-10-27**: B절을 구현했다(FR-10~15, `chore/adr-002-remnants` `545270b`, 루트 `F000-dormant-410`). 서버 동면 410(`SRV-REQ-009` FR-7 · 8)과 같은 PR — 서버만 바꾸면 `Promise.all` 이 홈 전체를 실패시킨다. 블록 셋(보유 요약 = `appPortfolioService.getSummary` 재사용 · 안 읽은 알림 수 · 시장 개요)을 `allSettled` 로 받고 실패 블록만 `null` + `degradedBlocks`. FR-10 의 "블록 함수 구조"는 F006(`BFF-REQ-027`)으로 둔다 — 지금 소비처 0건. 덧: main 에서도 서버 `/dashboard` · `/investment-insight/top` 이 언제나 500 이라 이 경로는 이미 실패하고 있었다. 남은 것: C절 · FR-6 1주 로그. 근거: `requirements/reports/checklists/BFF-REQ-007.md` §10
- **2026-09-22**: A절을 구현했다(`BFF-REQ-036` FR-4). 닫힌 것: FR-1~5(feed 등록 해제 · 파일 유지 · proxy 동면 경로 제거 · `410 { code: 'ENDPOINT_DORMANT', revivable: true }` · `DORMANT_PATHS` 상수 · 마운트 지점당 1회 로그). 남은 것: FR-6(1주 로그 확인, 2026-09-29) · B절 · C절. 근거: `requirements/reports/checklists/BFF-REQ-007.md` §9
- **2026-09-21**: 스토리보드 갭 감사 + ADR-002 반영. 추가: H절 FR-70~74(종목 검색 · 추적 상한 409 전달 · 신호 필드 없음 — D8 · D4) · I절 FR-80~86(뉴스 뷰모델 `sentiment` · `symbols` 유지 · `isBookmarked` · 북마크 3경로 · 알림과 분리 — B11 · D5) · J절 FR-90~91(목표 수량 proxy 통과 — B5). 개정: FR-14 · 20 알림 2종 → 1종, 홈 최종 형태 5블록 → F006 3블록(D6). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
- **2026-09-18**: D·E·F절을 구현하고 `in-progress` 로 옮겼다. 닫힌 것: FR-30~34(뉴스 프리뷰 실데이터) · FR-40~43(관심 종목 조립 · `priceStale` · 0건 빈 배열) · FR-50~52(`period` 교정하지 않고 422). 남은 것: A절 FR-1~6(동면 route 410) · B절 FR-10~15(홈 조립 재작성) · C절 FR-20~24(알림 2종) · G절 FR-60~64(온보딩·인증). 근거: `requirements/reports/checklists/BFF-REQ-007.md`
- **2026-09-18**: G절을 구현했다. 닫힌 것: FR-60~64(proxy `register` 제거 · 온보딩 3라우트 · `check` 무인증 + rate limit · `403` + `reasonCode` 그대로). `users/password`·`users/account` proxy 도 함께 제거. 남은 것: A절(동면 410) · B절(홈 조립) · C절(알림 2종). 근거: `requirements/reports/checklists/BFF-REQ-007.md` §6~§8
