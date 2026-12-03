---
id: FE-REQ-011
feature: F000
area: fe
kind: FUNC
title: "투자 > F000 정리 · 편집 기능 정의 — 수리 동작 · 상태 동기화 · 문구 정리"
priority: high
labels: [기능 정의, 투자, fe, func, fsd, repair, state-sync, i18n]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F000 정리 · 편집의 웹 기능 동작을 정의한다. 관심 종목 · 검색 · 북마크 · 목표 수량 폼의 상태 동기화, WebSocket 마지막 수신 시각, 터치 선택, 반응형 동작, 사용자 노출 문구 정리, 초대 · 인증 축소, 동면 경로 호출 제거를 다룬다.

수리 9건의 동작 규칙과 초대의 상태 관리, 그리고 사용자 노출 문구를 `shared/i18n` 으로 모으는 작업이다. 별 아이콘 · ☆ 는 금액이 아니므로 낙관적 갱신을 허용하고, 금액 · 진행률은 서버 값을 그대로 표시한다.

---

## Feature Description

### 관심 종목 상태 동기화 (FR-1 ~ FR-7)

실시간 탭의 별 아이콘과 관심 종목 탭 목록이 같은 상태를 본다.

| ID | 항목 | 동작 |
|---|---|---|
| FR-1 | 단일 소스 | 관심 종목은 `entities/market/model` 의 단일 소스다. 두 화면이 같은 쿼리를 구독한다 |
| FR-2 | 추가 / 제거 | `features/toggle-watchlist` 의 mutation 이다. 성공 시 관심 종목 쿼리를 무효화한다 |
| FR-3 | 낙관적 갱신 | 허용한다. 별 아이콘은 금액이 아니고 즉시 반응이 중요하다 |
| FR-4 | 실패 | 낙관적 갱신을 되돌리고 토스트를 띄운다 |
| FR-5 | 상한 | 서버가 판정한다. 프론트가 세지 않는다. 상한은 추적 10(보유 제외 — D8, 2026-09-21)이다. `409 TRACKED_ASSET_LIMIT` 이면 낙관적 ★ 를 되돌리고(FR-4) 토스트 대신 인라인 안내(`FE-REQ-010` FR-75). 카운터는 응답 · 무효화 후 BFF `tracked.count` 로만 바뀐다 |
| FR-6 | 같은 쿼리 | 검색 화면 · 시세 표 · 관심 종목 탭의 ★ 가 같은 쿼리를 본다. 검색 결과의 `isTracked` 는 mutation 성공 시 검색 쿼리도 무효화해 맞춘다 (D8, 2026-09-21) |
| FR-7 | 보유 종목 ★ | 보유 종목(`isHeld`)의 ★ 해제 mutation 을 보내지 않는다. 버튼이 비활성이다 (D8, 2026-09-21) |

### 종목 검색 동작 (FR-80 ~ FR-84, 2026-09-21 D8)

| ID | 항목 | 동작 |
|---|---|---|
| FR-80 | 검색어 상태 | `features/search-asset` 의 로컬 상태 + URL `?q=` 동기화(뒤로가기 · 새로고침 복원). 전역 스토어에 두지 않는다. `?q=` 동기화는 `/search` 주소로 연 모달만(`syncUrl`)이고 다른 화면에서 연 모달은 주소를 바꾸지 않는다(`FE-REQ-066` FR-5) |
| FR-81 | 입력 | 디바운스 300ms. 이전 요청은 `AbortSignal` 로 취소한다. 응답이 뒤바뀌어 늦은 결과가 이기지 않게 한다 |
| FR-82 | 빈 검색어 | 앞뒤 공백 제거 후 빈 문자열이면 요청하지 않고 최근 검색 · 추적 목록을 보여준다 |
| FR-83 | 최근 검색 | 결과 행을 눌렀을 때만 저장한다(타이핑마다 저장하지 않는다). 칩마다 × 로 하나씩 지운다. 저장은 바로(모달이 닫혀도 남게). `localStorage` 접근은 try/catch — 실패해도 화면은 동작 (Could) |
| FR-84 | 클라이언트 전용 | 검색은 클라이언트 컴포넌트다. 서버 컴포넌트에서 사용자별 검색을 미리 렌더하지 않는다(`isTracked` 가 캐시에 섞이지 않게) |

### 뉴스 북마크 동작 (FR-85 ~ FR-88, 2026-09-21 D5)

| ID | 항목 | 동작 |
|---|---|---|
| FR-85 | ☆ 토글 | `features/toggle-news-bookmark` 의 mutation. 낙관적 갱신 허용(금액이 아니다). 성공 시 뉴스 쿼리 · 북마크 목록 쿼리를 무효화한다 |
| FR-86 | 단일 소스 | 같은 기사가 프리뷰 · 북마크 목록 두 곳에 보여도 ☆ 상태가 같다 — 기사 id 기준 |
| FR-87 | 연타 | 마지막 의도만 보낸다(토글 중 버튼 비활성). mutation 재시도 0회 |
| FR-88 | 알림 | 북마크는 알림 상태(안 읽은 수 · 배지)를 건드리지 않는다 |

### 목표 수량 폼 (FR-90 ~ FR-92, 2026-09-21)

모두 기본안(감사 문서 B5), Should.

| ID | 항목 | 동작 |
|---|---|---|
| FR-90 | `금액` / `수량` 전환 | 반대쪽 입력값을 보내지 않는다. 서버는 택일을 422 로 검사한다 |
| FR-91 | 수량 입력 | 문자열로 받아 그대로 보낸다. `Number()` 변환으로 소수 자리를 잃지 않는다 |
| FR-92 | 진행률 · 현재 수량 | 프론트가 계산하지 않는다. 서버 값을 표시한다(공통 기준 ③) |

### WebSocket 마지막 수신 시각 (FR-10 ~ FR-14)

| ID | 항목 | 동작 |
|---|---|---|
| FR-10 | 수신 시각 | WS 메시지 수신 시각을 저장한다 |
| FR-11 | 표시 | 헤더에 그 시각을 상대 시간 또는 절대 시각으로 표시한다 |
| FR-12 | 끊김 | WS 가 끊기면 `연결 끊김 · 재연결 중` 을 표시한다. 오래된 시각을 그대로 두면 사용자가 최신이라고 오해한다 |
| FR-13 | 갱신 범위 | 시각 갱신이 테이블 전체를 리렌더하지 않는다. 헤더만 갱신 |
| FR-14 | 하드코딩 | 문자열 `"실시간 오늘 19:30 기준"` 이 코드에 0건이다 |

### 터치 선택 (FR-20 ~ FR-23)

| ID | 항목 | 동작 |
|---|---|---|
| FR-20 | 행 선택 | `onClick` 을 추가한다. `onMouseEnter` 는 유지한다(PC hover 동작을 없애지 않는다) |
| FR-21 | 키보드 | `onKeyDown` Enter / Space 선택을 추가한다 |
| FR-22 | 선택 표시 | 선택된 행을 시각적으로 표시하되 hover 와 선택을 구분한다. 선택 행에는 색을 칠하지 않고(05b0427 사용자 결정) 선택은 우측 프리뷰가 말한다 |
| FR-23 | hover | 터치 기기에서 hover 가 sticky 가 되지 않게 한다(`@media (hover: hover)`) |

### 반응형 동작 (FR-30 ~ FR-32)

| ID | 항목 | 동작 |
|---|---|---|
| FR-30 | 프리뷰 접기 | 모바일에서 `MarketPreview` 를 아래로 접는다. 조건은 CSS 미디어 쿼리이고 JS 분기를 만들지 않는다(SSR 불일치 위험) |
| FR-31 | JS 판단 | JS 로 뷰포트를 판단해야 하면 마운트 후에만 한다. 서버 렌더 결과가 달라지면 하이드레이션이 깨진다 |
| FR-32 | 표 스크롤 | 종목 선택 시 스크롤 위치를 유지한다. 선택마다 맨 위로 튀지 않게 (Should) |

### 문구 정리 — `shared/i18n` (FR-40 ~ FR-44)

`HTTP_ERROR_MESSAGE` · `TOAST_MESSAGES` · `ERROR_MESSAGE` 를 한곳으로 모은다.

| ID | 항목 | 동작 |
|---|---|---|
| FR-40 | 사용자 노출 문구 | 전부 `shared/i18n` 으로 옮긴다 |
| FR-41 | 상수 파일 | URL · 상수만 남는다 |
| FR-42 | 오타 | `덜 썻어요` → `덜 썼어요` 를 i18n 카탈로그에서 고친다 |
| FR-43 | 금지 표현 검사 | 카탈로그에 적용한다: "확실" · "무조건" · "보장" · "100%" · "당신은" · "점수" · "등급" |
| FR-44 | 서버 코드 | `reasonCode` · `messageCode` 를 i18n 키로 매핑한다. 매핑 없는 코드는 렌더하지 않는다 |

### 초대 · 로그인 (FR-51 ~ FR-56, FR-60 ~ FR-63)

온보딩 단계는 도메인 선택(모으기 · 쓰는 돈 · 투자) → 고른 도메인 첫 기록 하나 → 끝이다(`FEATURE-015` FR-1 · `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4).

| ID | 항목 | 동작 |
|---|---|---|
| FR-51 | 코드 확인 | 코드 입력 중 `invite/check` 를 디바운스(300ms)해서 부른다. 타이핑마다 부르지 않는다 |
| FR-52 | 수락 | `invite/accept` 는 mutation. 재시도 0회 — 코드가 소진된다 |
| FR-53 | 성공 | 토큰을 저장하고 홈으로 이동한다. 저장 위치는 쿠키(httpOnly — `FE-REQ-013` FR-80 2단계 `721063fc`) |
| FR-54 | 실패 | `reasonCode` 3종을 각각 다른 문구로. 상한 초과는 서버가 노출하지 않으므로 일반 실패로 처리한다 |
| FR-55 | 비밀번호 | 입력은 `type="password"` + `autoComplete="new-password"` |
| FR-56 | 재진입 | 온보딩 중 이탈 후 재진입 시 완료한 단계를 건너뛴다 |
| FR-60 | 인증 축소 | 회원가입 · 비밀번호 변경 · 계정 삭제 화면과 훅을 제거한다 |
| FR-61 | 직접 진입 | 그 경로로 직접 진입하면 `/` 로 리다이렉트한다 |
| FR-62 | 토큰 만료 | refresh 를 시도하고 실패하면 로그인으로 보낸다. 공개 경로(공개 금융 팁 글)에서는 세션만 비우고 제자리 |
| FR-63 | 로그인 화면 | 초대 안내를 넣는다: `아직 계정이 없나요?` / `초대 코드로 시작하기` |

### 동면 경로 호출 제거 (FR-70 ~ FR-73)

| ID | 항목 | 동작 |
|---|---|---|
| FR-70 | 호출 | 미션 · 포인트 · 업적 · 피드 · 대시보드 · 랭킹 API 호출을 전부 제거한다 |
| FR-71 | 훅 · 쿼리 키 | 관련 훅 · 쿼리 키를 제거한다 |
| FR-72 | 410 | 410 응답을 받는 코드가 0건이어야 한다. BFF 410 로그로 검증한다 |
| FR-73 | 화면 · 위젯 | 그 화면 · 위젯이 있으면 제거한다. 단 변경 금지 목록 항목은 제거하지 않는다 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: FR-14 확인은 `FE-REQ-010` FR-2 에서. FR-13 은 헤더를 `RealtimeAsOf` 로 떼어 표가 리렌더되지 않게 했다. FR-10 은 수신 시각을 `entities/market/model` 이 아니라 `wsClient.getLastMessageAt()` 에 둔다(수신 시각은 시세가 아니라 연결의 사실이고 `shared/api` 가 그 연결을 소유한다)
  - 구현: FR-22 `aria-selected` 를 둔다(`memoKey` 누락으로 첫 행에 멈춰 있던 것을 고침)
  - 구현: 로그인은 `POST /api/auth/login`(BFF 프록시 · `{email,password}` → `{user,accessToken,refreshToken}`), 401 이면 `apiFetch` 가 갱신하고 1회 재시도, 리프레시까지 거부되면 세션을 비우고 로그인으로
  - 확인(수용 기준): 관심 종목 단일 소스 · 두 화면 동기화 · 별 낙관적 갱신 + 실패 시 되돌림 · WS 마지막 수신 시각 · 끊김 표시 · 시각 갱신이 표 전체를 리렌더하지 않음(Profiler) · `"실시간 오늘 19:30 기준"` 0건 · `onClick` 추가 + `onMouseEnter` 유지 · 키보드 선택 · hover/선택 구분 · 터치 hover sticky 없음 · `MarketPreview` 접힘 CSS 미디어 쿼리(JS 분기 0) · 하이드레이션 경고 0 · 사용자 문구 `shared/i18n` · `constants/api.ts` 문구 0 · `덜 썻어요` 0 · 금지 표현 검사 · 매핑 없는 서버 코드 비렌더 · 온보딩 단계가 서버 응답으로 결정 · `invite/check` 디바운스(타이핑 5회 → 요청 1회) · `invite/accept` 재시도 없음 · 재진입 시 완료 단계 건너뜀 · 회원가입 · 비밀번호 · 계정삭제 화면 · 훅 0 · 직접 진입 `/` 리다이렉트 · 로그인 초대 안내 · 동면 API 호출 0(BFF 410 로그 1주 검증) · 변경 금지 목록 유지
  - 확인(수용 기준 2026-09-21): 추적 상한 409 에서 ★ 되돌림 + 인라인 안내 · 한 번의 토글로 검색 · 시세 표 · 관심 종목 탭 ★ 일치 · 보유 ★ 해제 요청 0 · 검색 디바운스(5회 → 1회) + 늦은 응답이 최신 결과를 덮지 않음 · `?q=` 새로고침 복원 · ☆ 낙관적 + 실패 시 되돌림 + 프리뷰 · 북마크 목록 일치 · 북마크가 알림 배지를 바꾸지 않음 · 수량 목표 요청 본문에 금액 필드 없음 + 소수 자리 보존
  - 배경: 선행 `FE-REQ-010`(UI) · `FE-REQ-009`(FSD) · `BFF-REQ-008`. 규칙 `i18n-policy.md` · `state-convention.md` · `ssr.md`
  - 결정 대기(Open Questions): 토큰 저장을 언제 쿠키로 옮길지(`FE-REQ-008`, 2026-11-05 닫힘) · 관심 종목 낙관적 갱신이 "금액 화면 낙관적 갱신 금지" 원칙과 충돌하지 않는지(별 아이콘은 금액이 아니므로 허용) · `MarketPreview` 접힘을 CSS 로만 처리할 수 있는지(마운트 후 판단 — FR-31)
  - 정정(2026-10-29 전수 조사): 옛 "`constants/api.ts` 에 문구 · `period=miniute`" 는 지난 일 — 문구 `@repo/core/http`, 기간 `ChartPeriod` enum. FR-53 토큰은 아직 `localStorage` 라던 서술은 2026-11-05 닫힘. FR-30 모바일 접기는 768 미만 안내(`FE-REQ-043`)로 웹에선 해당 없음
  - 정정(2026-11-06 서버 S3a, 루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`): 온보딩 3스텝(초대 → 첫 보유 기록/계좌 → 적립 · 목표)과 그 계약(`/api/onboarding/status` · `/api/app/onboarding/status` · 단계 키 `link_account` · `first_holding` · `set_plan` · 건너뛰기)은 은퇴. 은퇴한 FR: FR-50(온보딩 단계를 서버 `onboarding/status` 가 결정, 프론트는 판단하지 않는다)
  - 이전 값: FR-7 구현은 검색 화면만이었고 관심 종목 탭은 행에 `isHeld` 가 없어 해제할 수 있었다(2026-10-30 이후 서버 행 `isHeld` 로 검색 + 관심 종목 탭 모두 막음). FR-63 문구는 "초대 코드가 있으신가요?" 였으나 계정이 없는 사람이 읽는 문장으로 바꿨다(2026-09-23)
- **2026-11-26**: 걸침 — `FE-REQ-062`(`feat/fe-req-062-interaction-motion`): 표 행 `transition: all` → 칸(`td`) 면 전환(`HOVER_TRANSITION`). 터치 기기 호버 판정(`hover: hover`) 그대로
- **2026-11-20**: 파일만 걸침 — `ADR-012`(RN 폐기 → 휴대폰 PWA `/m`): 이 REQ 파일의 주석 · 문서에서 지운 RN REQ 참조를 `ADR-012` 로 바꿨다(`apps/mobile` 레이어 규칙 · 훅 시험 케이스는 뺐다). 동작 변경 0. 루트 `requirements/specs/done/F019-s0-decision-slice.md`
- **2026-11-20**: `FE-REQ-072` 가 걸침 — 표 호버 주석에서 기준 서비스 이름을 지웠다(사용자 2026-11-20 "토스 언급 지우고" — 이름 검사 `check-done.mjs` 6번 목록에 넣음). 값 · 동작 변경 0
- **2026-11-18**: 파일만 걸침(`feat/f006-alerts-screen`) — `@repo/ui` 표 정렬 화살표 색을 `text.tertiary` → `neutral.500`(같은 옛 hex — 토큰이 바뀌어도 모양 그대로). 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/domain-invest/src/features/toggle-watchlist/ui/WatchlistStarButton.tsx` — 게스트 ★ → 로그인 링크(모든 ★ 자리 한 곳)
  - `salt-microFe/packages/web-shared/src/api/apiFetch.ts` — 401 → 게스트 발급 · 첫 호출 전 미리 받기 · WS 국내 구독 게스트 허용
  - `salt-microFe/packages/web-shared/src/api/refreshSession.ts` — 401 → 게스트 발급 · 첫 호출 전 미리 받기 · WS 국내 구독 게스트 허용
- **2026-11-09**: FE-066 · 067(검색 모달 · 머리 내비 — 커밋 `b37bf890`, 루트 `requirements/specs/in-progress/FE-066-067-search-header-slice.md`) — FR-80 정정(`?q=` 는 `/search` 로 연 모달만) · FR-83 칩마다 × · **결함 고침** 최근 검색 저장이 setState 업데이터 안이라 모달 언마운트로 사라졌다 → 바로 저장
- **2026-11-05**: 금융 팁 S2b 확인 2회차(루트 `requirements/specs/done/MONEY-S2b-tips-quiz-diff-slice.md`) — 이 REQ 에 걸린 몫: 세션 갱신 실패 뒤 로그인 이동(FR-62 후반)의 공개 경로 예외가 `isPublicPath`(접두) — 공개 금융 팁 글에서는 세션만 비우고 제자리 (`cf93acb1`)
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): FR-53 저장 위치가 **쿠키**가 됐다(머리 정정의 "아직 `localStorage`" 닫힘) · 갱신(FR-62)은 셸 Route Handler 로 · `RedirectSignedIn` 은 `useHasSession`(`721063fc`)
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — **기존 결함 수정** `f6587a53` — 로그인 화면(`RedirectSignedIn`)이 Redux 사용자(`USER`)로, 셸 미들웨어 표지 쿠키는 토큰으로 판단해 토큰 없이 `USER` 만 남은 브라우저는 들어올 때마다 로그인 화면이 비쳤다가 홈으로 갔다(사용자 보고 "여전히 localhost:3000 들어가면 로그인 창 갔다가 홈으로"). 판단을 토큰(`useHasAccessToken`) 하나로 · 토큰 없는 `USER` 는 복원(`useInitializeAuth`) 때 지운다 — 이 REQ 의 로그인 화면 판단이 바뀌었다(FR-61 "보호는 미들웨어 몫"은 그대로)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 11개(경로 이동 내용 무변경 6 · 수정 5 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- **2026-10-30**: 파일만 걸침 — 웹 `messages.ts` · `types.ts` · 서버 `ports.ts`(파일이 이 REQ 를 언급) — 차트 주기 `week` 추가. 검색 · 관심 동작 무변경. 이 REQ 내용 무변경 — F004 슬라이스 19 차트 1주 탭. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-30**: **검색 동작 · 상한 구현**(`c7e13616`) — FR-5 상한 409 → 인라인(토스트 없음) · FR-6 별 → 관심 목록 · 검색 같이 무효화 · FR-7 보유 ★ 해제 막기(검색 + 관심 종목 탭 — 서버 행 `isHeld`) · FR-80 주소 `?q=`(replace) · FR-81 300ms · 앞 요청 취소(쿼리 키) · FR-82 공백 제거 · 빈 값은 추적 목록 · FR-83 행을 눌렀을 때만 최근 검색 저장(try/catch) · FR-84 클라이언트 전용. FR-3 · 4(낙관적 갱신)는 기존 결정 그대로 — 관심 행에 가격이 있어 그리지 않는다(`useToggleWatchlist` 주석). 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-28**: `F000-api-error-normalize`(파일만 걸침) — `apiFetch` 에 410 개발 경고 · `SignInError` → `ApiError`(`code` 그대로 — 로그인 문구 매핑 무변경). 동작 무변경(4xx 재시도 0 유지)
- **2026-09-23**: **FR-62 · FR-63 구현.** 로그인이 MSW 목(`POST /api/v1/auth/login`)을 부르고 있던 것을 실제 계약(`POST /api/auth/login`, BFF 프록시 · `{email,password}` → `{user,accessToken,refreshToken}`)으로 바꿨다. 401 이면 `apiFetch` 가 갱신하고 1회 재시도하며, 리프레시까지 거부되면 세션을 비우고 로그인으로 보낸다. FR-63 문구는 "아직 계정이 없나요? / 초대 코드로 시작하기" 로 **바꿨다**(계정이 없는 사람이 읽는 문장). 근거 `reports/checklists/FE-REQ-011.md` §10
- **2026-09-21**: **스토리보드 갭 감사 반영.** 추가: FR-6 · 7(★ 단일 소스에 검색 포함 · 보유 ★ 해제 금지 — D8) · FR-80~84(검색 동작 — 디바운스 · 취소 · URL 동기화 · 최근 검색 로컬) · FR-85~88(북마크 — 낙관적 · 단일 소스 · 알림과 분리, D5) · FR-90~92(목표 수량 폼, 기본안 B5). 개정: FR-5 상한이 실제로 생겼다(추적 10, `409 TRACKED_ASSET_LIMIT`). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
- **2026-09-21**: **터치 선택 절 판정.** FR-23 pass(`(hover: hover)`) · FR-30 유지. **FR-22 는 다르게** — 선택 행에 색을 칠하지 않는다(05b0427 사용자 결정, 팔레트 밖 보라). 선택은 우측 프리뷰가 말하고 `aria-selected` 를 둔다 — 그 값이 `memoKey` 누락으로 첫 행에 멈춰 있던 것을 고쳤다. 같은 작업에서 `MarketOrder.Ascending` 이 빈 문자열이던 것(오름차순 = 내림차순)과 기간 변동률 표시를 고쳤다. 근거: `requirements/reports/checklists/F000-market-table.md`
- **2026-09-21**: **실시간 수신 표시를 구현하고 `in-progress` 로 옮겼다.** 닫힌 것: FR-11 · FR-12("연결 끊김 · 재연결 중", 기준 시각을 쓰지 않는다) · FR-13(헤더를 `RealtimeAsOf` 로 떼어 표가 리렌더되지 않는다) · FR-14(`FE-REQ-010` FR-2 에서). **FR-10 은 다르게** — 수신 시각을 `entities/market/model` 이 아니라 `wsClient.getLastMessageAt()` 에 둔다. 수신 시각은 시세가 아니라 연결의 사실이고 `shared/api` 가 그 연결을 소유한다. **남은 것**: FR-1~5 · FR-20~73 중 미구현분. 근거: `requirements/reports/checklists/F000-realtime-reliability.md`
