# FE-REQ-011 (F000 FUNC) — 검증 체크리스트

- REQ: `requirements/specs/in-progress/FE-REQ-011-watchlist-star-button-feature.md`
- 브랜치: `feat/f000-watchlist-tab`(#41) · `feat/f000-invite-onboarding-slice`(#42) ·
  `feat/f000-realtime-reliability`(#43) · `feat/f000-market-table`(#44)
- 검증일: 2026-09-18 ~ 2026-09-21 (근거 기록) · 이 문서는 2026-09-22 머지 후 백필
- 상태: **부분 완료** — 관심 종목 동기화 · 실시간 수신 표시 · 터치 선택 · 반응형 · 초대 상태가 닫혔고,
  **2026-09-23 에 인증 축소의 FR-62 · FR-63 이 닫혔다**(§10). 문구 정리 · FR-61 · 동면 호출 제거 ·
  2026-09-21 추가분은 미착수
- **전 영역 통합 기록**: 루트 `requirements/reports/checklists/F000-watchlist-tab.md` ·
  `F000-invite-onboarding.md` · `F000-realtime-reliability.md` · `F000-market-table.md`

코드 위치는 `apps/web/src` 기준이다. "코드" 표시는 실행 실측 없이 코드로만 확인한 것이다.

## 1. 상태 동기화 — 관심 종목 (FR-1~7)

| FR | 판정 | 근거 · 위치 |
|---|---|---|
| FR-1 단일 소스 · 같은 쿼리 | **pass** | `marketQueryKeys.watchlist` 하나를 두 탭이 본다. 루트 watchlist §1 #6 |
| FR-2 `features/toggle-watchlist` mutation · 무효화 | **pass** | `useToggleWatchlist` — `onSettled` 에서 watchlist 키 무효화 |
| FR-3 낙관적 갱신 허용 | **다르게** | 하지 않는다. 행에 현재가가 있어 미리 그리려면 가격을 지어내야 한다(`useToggleWatchlist` 주석). 토글 중 버튼 비활성 |
| FR-4 실패 시 되돌림 + 토스트 | **미충족** | 되돌릴 낙관 상태는 없지만 **실패를 알리는 표시도 없다** — 무효화 후 별이 원래대로 돌아갈 뿐이다 |
| FR-5 상한 409 `TRACKED_ASSET_LIMIT` 인라인 안내 | 미착수 | 2026-09-21 개정. 서버 상한 미구현 |
| FR-6 검색 · 표 · 탭 ★ 같은 쿼리 | 미착수 | 검색 화면 없음 |
| FR-7 보유 종목 ★ 해제 금지 | 미착수 | |

## 2. 종목 검색 · 뉴스 북마크 · 목표 수량 (2026-09-21 추가)

| FR | 판정 | 비고 |
|---|---|---|
| FR-80~84 검색 동작 | 미착수 | `features/search-asset` 없음 |
| FR-85~88 북마크 동작 | 미착수 | `features/toggle-news-bookmark` 없음 |
| FR-90~92 목표 수량 폼 | 미착수 | |

## 3. WebSocket 마지막 수신 시각 (FR-10~14)

| FR | 판정 | 근거 · 위치 |
|---|---|---|
| FR-10 수신 시각을 `entities/market/model` 에 | **다르게** | `wsClient.getLastMessageAt()` — 수신 시각은 시세가 아니라 연결의 사실이다(`a76cec1`) |
| FR-11 헤더에 시각 표시 | **pass** | "실시간 오늘 12:09 기준" (Playwright 1440) |
| FR-12 끊기면 "연결 끊김" | **pass** | BFF WS 종료 2.5초 뒤 "실시간 연결 끊김 · 재연결 중", 재기동 뒤 복구 |
| FR-13 시각 갱신이 표를 리렌더하지 않는다 | **pass** | 헤더를 `RealtimeAsOf` 로 분리(`a76cec1`). Profiler 측정은 없다 |
| FR-14 하드코딩 `"실시간 오늘 19:30 기준"` 0건 | **pass** | `350f3e7` (`FE-REQ-010` FR-2) |

## 4. 터치 선택 · 반응형 (FR-20~32)

| FR | 판정 | 근거 · 위치 |
|---|---|---|
| FR-20 `onClick` 추가 · `onMouseEnter` 유지 | **pass** | `350f3e7` |
| FR-21 키보드 Enter/Space | **pass** | `entities/market/lib/rowSelection.ts` (두 표 공통) |
| FR-22 선택 시각 표시 · hover 와 구분 | **다르게** | 선택 행에 색을 칠하지 않는다(`05b0427` 사용자 결정). 우측 프리뷰 + `aria-selected`. 첫 행에 멈춰 있던 `aria-selected` 를 `85913fc` 에서 고쳤다 |
| FR-23 sticky hover 방지 | **pass** | `(hover: hover)` 안에서만 칠한다(`85913fc`) |
| FR-30 모바일 프리뷰 접기 — CSS | **pass** | 375 에서 아래로 접힘(`8a8b321`). 루트 market-table §3 |
| FR-31 JS 뷰포트 판단은 마운트 후 | **pass (코드)** | `shared/lib/useElementWidth.ts` — `useEffect` 안에서 `ResizeObserver`. `matchMedia`/`innerWidth` 사용 0 |
| FR-32 선택 시 표 스크롤 위치 유지 | 미착수 | 측정 기록 없음 |

## 5. 문구 정리 (FR-40~44)

| FR | 판정 | 근거 · 위치 |
|---|---|---|
| FR-40 사용자 문구를 `shared/i18n` 으로 | 미착수 | `HTTP_ERROR_MESSAGE` · `TOAST_MESSAGES` · `ERROR_MESSAGE` 는 `packages/core/src/http/constants.ts` 에 `NETWORK` · `HTTP_STATUS_CODE` 와 함께 있고 `shared/i18n` 은 재수출만 한다. 슬라이스 문구는 `FE-REQ-009` 에서 `model/messages.ts` 로 갔다 |
| FR-41 `constants/api.ts` 에 URL · 상수만 | 미착수 | 앱에 그 파일은 없다. 같은 문제가 위 `constants.ts` 로 옮겨 갔다 |
| FR-42 `덜 썻어요` 오타 | **pass** | `8d7574a`. 남은 1건은 수정 경위 주석 |
| FR-43 금지 표현 검사 | 미착수 | 검사 스크립트 · lint 없음 |
| FR-44 서버 코드 → i18n 키, 매핑 없으면 미렌더 | **부분** | 초대 경로만 — 매핑 없는 코드는 `unknownError` 로(`InviteCodeForm` `submitErrorOf`). 다른 경로는 확인하지 않았다 |

## 6. 초대 · 온보딩 상태 (FR-50~56)

| FR | 판정 | 근거 · 위치 |
|---|---|---|
| FR-50 단계를 서버가 결정 | **pass** | `OnboardingFlow` 가 BFF `nextStep` 을 쓴다. 인덱스 변환만 한다 |
| FR-51 `invite/check` 디바운스 300ms | **다르게** | **400ms** + 6자 게이트 + 코드별 캐시 키. 루트 invite §1 #14 |
| FR-52 `invite/accept` 재시도 0 | **pass (코드)** | `useAcceptInvite` 에 `retry` 설정 없음(TanStack mutation 기본 0). `useInviteCheck` 도 `retry: false` |
| FR-53 성공 시 토큰 저장 · 홈 이동 · **쿠키** | **미충족** | `writeSession` 이 **`localStorage`** 에 저장한다. 수락 뒤 홈이 아니라 온보딩 다음 단계를 보여 준다(상태 무효화). 쿠키는 `FE-REQ-013` |
| FR-54 실패 `reasonCode` 3종 다른 문구 | **pass** | `INVITE_REASON_MESSAGES`. 상한 초과는 입력 중에는 노출되지 않고 **수락 시점에만** 별도 문구가 있다 |
| FR-55 `type="password"` · `new-password` | **pass (코드)** | `InviteCodeForm` 비밀번호 `TextField` |
| FR-56 재진입 시 완료 단계 건너뜀 | **pass (코드 · 계약)** | 서버 `nextStep` = 첫 미완료(루트 invite §1 #10). **화면 실측 없음** |

## 7. 인증 축소 · 동면 호출 (FR-60~73)

| FR | 판정 | 근거 · 위치 |
|---|---|---|
| FR-60 회원가입 · 비밀번호 · 계정삭제 화면 · 훅 제거 | **pass** | 회원가입 화면은 구현된 적이 없었다. `/signup` 을 `PUBLIC_PATHS` 에서 제거(`bfe19ba`). 세 경로를 부르는 코드 grep 0 |
| FR-61 그 경로 직접 진입 → `/` | 미착수 | 비공개 경로 가드가 없다. 자리는 쿠키 이관 뒤의 미들웨어다(`FE-REQ-013`) |
| FR-62 만료 시 refresh · 실패 시 로그인 | **pass** (2026-09-23) | `@repo/core/auth` 의 `withAuthRefresh`(+테스트 9) 를 `apiFetch` 에 얹었다. 실패 시 세션을 비우고 `window.location.replace(/)` — 공개 경로 제외(`PUBLIC_PATHS` 첫 소비처). 실측: 로그인 200 → 코치 200 → `POST /api/auth/refresh` 200 |
| FR-63 로그인 화면 초대 안내 | **pass** (2026-09-23) | 폼 아래 "아직 계정이 없나요? / 초대 코드로 시작하기" → `/onboarding`. 문구는 스펙의 "초대 코드가 있으신가요?" 와 다르다(계정이 없는 사람이 읽는 문장으로 바꿨다) |
| FR-70~73 동면 API 호출 · 훅 · 화면 제거, 410 0건 | 미착수 | 2026-09-22 grep 으로 앱 코드 호출 0건이지만 MSW `rankingHandlers` 등록이 남아 있고, BFF 410 이 없어 FR-72 검증 수단이 없다 |

## 8. 명령

루트 체크리스트의 게이트를 따른다 — `check-types` · `lint`(`--max-warnings 0`) · `build` pass
(#41~#44). **웹에 테스트 러너가 없다** — 위 판정은 Playwright · curl 실측 또는 코드 확인이다.

## 9. 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| FR-13 Profiler 측정 · 하이드레이션 경고 0건 | 측정하지 않았다 | 웹 테스트 러너(`FE-REQ-013`) |
| 끊김 문구 375/390 | 1440 만 봤다(루트 realtime §5) | 다음 투자 화면 작업 |
| 온보딩 화면 브라우저 실측 (FR-50 · 56) | 계약만 curl 로 확인 | 이월 — 루트 invite §5 |
| FR-53 쿠키 | 토큰이 `localStorage` | `FE-REQ-013` |
| FR-40 · 41 문구 위치 | F000 에서 다루지 않았다 | 별도 작업 — `@repo/core/http` 분리 |

## 10. 세션 슬라이스 (2026-09-23, `feat/fe-token-refresh`)

로그인이 **MSW 목**(`POST /api/v1/auth/login` → `token: "mock-jwt-token"`)을 부르고 있었다.
화면은 그 문자열을 세션으로 저장했고 `/api/app/*` 는 전부 401 이었다 — 사용자에게는
"로그인은 됐는데 데이터가 없는" 상태로 보였다(코치 "지금 판단을 불러올 수 없습니다"의 원인).

| 확인 | 결과 |
|---|---|
| 초대 수락 | `POST /api/app/onboarding/invite` **201** · `{ user, accessToken, refreshToken }` |
| 로그인 | `POST /api/auth/login`(BFF 프록시) **200 · 90ms** · `{ user, accessToken, refreshToken }` · 오답 **401 `AUTH_INVALID_CREDENTIALS`** |
| 그 토큰으로 코치 | `GET /api/app/ai-coach/detail?symbol=BTC` **200 · 599ms** · 두 모드 `renderable: true` |
| 갱신 | `POST /api/auth/refresh` **200** · `{ accessToken }`(리프레시 토큰은 회전하지 않는다) |
| 만료 사슬 | 1시간 지난 토큰 → `detail` **401** → 갱신 **200** → 재시도 **200 · 9ms**. 죽은 리프레시는 **401 `AUTH_SESSION_EXPIRED`** |
| 갱신 정책 | `@repo/core` 단위 테스트 **9**(200 통과 · 401 1회 재시도 · 재시도 401 중단 · 무인증 401 제외 · 갱신 실패 시 그대로 · `init` 보존 · 단일 비행 3) |
| 로그인 화면 | 빌드 후 `next start -p 3100` 서버 HTML — 입력 2(`label` 이메일 · 비밀번호) · 버튼 1 · 브랜드 · 제목 · 초대 링크 |
| 게이트 | `check-types` · `lint`(monorepo, `--max-warnings 0`) · `pnpm test` **63**(core 20 · ui 43) · `build`(worktree) |

### 판단

- **갱신을 `apiFetch` 에 얹었다.** 호출하는 쪽에 두면 새 슬라이스가 잊고, 잊은 화면은 15분 뒤
  조용히 빈다. 규칙(1회 재시도 · `Authorization` 실은 요청만 · 동시 401 은 갱신 1회)은
  `@repo/core/auth` 에 두어 테스트가 붙고 RN 이 같은 것을 쓴다
- **갱신 호출을 `shared/api` 에 뒀다** — FSD 등록표는 "토큰 갱신"을 `auth` 슬라이스 책임으로
  적지만(`FE-REQ-009` §4) 부르는 쪽이 `shared` 다. `shared` → `entities` 는 훅이 막고, 주입으로
  뒤집으면 등록을 잊은 화면에서 갱신이 조용히 사라진다. 토큰을 읽고 쓰는 자리가 이미
  `shared/api/authToken.ts` 라 같은 판단을 따랐다
- **`User.id` 가 `number` 였다** — 목 응답(`id: 1`)이 타입을 정하고 있었다. 서버는 uuid 다
- `AuthGuard` → `RedirectSignedIn`. 로그인 안 한 사람을 **자기 자신으로 push** 하고 있었다

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| ~~브라우저 로그인 → 화면 동작~~ | — | **2026-09-23 사용자 확인 — 된다** |
| 브라우저 화면에서의 갱신 · 리다이렉트 | 만료 사슬 자체는 **실제 만료 토큰으로 검증**(401 → refresh 200 → 재시도 200). 남은 것은 `localStorage` 배선 | 확장 연결 시 화면으로 |
| 401 이 된 5경로의 화면 동작(`BFF-REQ-036` 미검증 항목) | 위와 같다 | 위와 같다 |
| FR-61 비공개 경로 가드 | 토큰이 `localStorage` 라 미들웨어가 읽을 수 없다 | `FE-REQ-013`(쿠키) |

## 2026-09-24 — 로그아웃 (헤더 프로필 메뉴)

사용자 요청 "로그아웃 만들어 줘 · 프로필 누르면 드롭다운(설정 · 로그아웃)". 새 슬라이스 `features/sign-out`(레지스트리 · `fsd-features.md` 등록).

| 확인 | 결과 |
|---|---|
| 프로필 클릭 → 메뉴 | `설정 (준비 중)` 비활성 · `로그아웃` (Playwright, `/home`) |
| 로그아웃 | `/` 로 이동 · `ACCESS_TOKEN` · `REFRESH_TOKEN` · `USER` 전부 null · React Query 캐시 `clear()` |
| 배치 | 홈은 **페이지**(`pages/home`)가 놓는다 — `home-briefing` 은 읽기 전용 위젯이라 feature 를 넣지 않는다. 투자 화면도 같은 `ProfileMenu` |
| 접근성 | 버튼 이름 = 보이는 이름 · 이메일(aria-label 로 덮지 않음). `ProfileSection` 의 `article` → `span`(버튼 안에 둘 수 있게) |
| 검증 | `check-types` · `lint --max-warnings 0` · `test:layer-check` 13/13 |

| 미검증 · 범위 밖 | 사유 | 언제 닫히나 |
|---|---|---|
| 서버 측 리프레시 토큰 무효화 | 서버 · BFF 에 로그아웃 경로가 없다(JWT, 서버 저장 없음) | `FE-REQ-013` 쿠키 세션 |
| 설정 화면 | 코치 성향 설정(FEATURE-004 FR-12) 화면이 없다 | F004 설정 슬라이스 |
| 실제 로그인 계정 실측 | 토큰을 스텁으로 넣고 BFF 를 Playwright route 로 가로챘다 | 사용자 가입 후 |

## 2026-10-28 — F000 웹 API 에러 정규화 (파일만 걸침)

| 항목 | 결과 |
|---|---|
| `shared/api/apiFetch.ts · features/sign-in` | `apiFetch` 에 410 개발 경고 · `SignInError` → `ApiError`(`code` 그대로 — 로그인 문구 매핑 무변경) |
| 검증 | check-types · lint · web · web-tax build · layer-check pass. 재시도 실측은 루트 `requirements/reports/checklists/F000-api-error-normalize.md` §2 |

미검증: 없음 — 판단 · 화면 무변경

## 2026-10-28 — 오류 문구 실화면 (F000 웹 API 에러 정규화 후속)

로그인 오류 3종(실 BFF 틀린 비밀번호 · 500 · 연결 실패) 문구가 `code` · `status` 로 골라지고 요청 1건 · 서버 문장 노출 0 — 루트 `requirements/reports/checklists/F000-api-error-normalize.md` §5

## 2026-10-29 REQ 전수 조사

- 머리 정정 블록: "현재 `constants/api.ts` 에 문구 · `period=miniute`"는 지난 일 — 문구 `@repo/core/http`, 기간 `ChartPer / FR-53 토큰은 쿠키가 아니라 아직 `localStorage`(`shared/api/authToken.ts` "그게 지금의 미달이다") — 쿠키 이전 주인은 ` / FR-30 모바일 접기는 768 미만 안내(FE-REQ-043)로 웹에선 해당 없음

## 2026-10-30 — F000 종목 검색 · 추적 자산 상한

| FR | 결과 |
|---|---|
| FR-5 | `isTrackedLimitError` → 인라인. 실화면 · 콘솔만(토스트 0) |
| FR-6 | `useToggleWatchlist` `onSettled` 두 키 · 행 `actionKey` — 제거 직후 별 "추가" |
| FR-7 | 검색 · 관심 종목 탭 보유 ★ 비활성(`aria-disabled`) — 실화면 둘 다 |
| FR-80~84 | `features/search-asset/lib/useAssetSearchQuery.ts` · `recentSearches.ts` — 주소 복원(뒤로) · 요청 1번 · 칩 |

실검증 · 실화면 상세는 루트 `requirements/reports/checklists/F000-asset-search.md` §2

미검증: 없음

## 2026-10-30 — F004 슬라이스 19 차트 1주 탭

- 파일만 걸침 — 웹 `messages.ts` · `types.ts` · 서버 `ports.ts`(파일이 이 REQ 를 언급) — 차트 주기 `week` 추가. 검색 · 관심 동작 무변경
- 미검증 · 범위 밖: 없음

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 11개(경로 이동 내용 무변경 6 · 수정 5 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2

## 2026-11-03 — MONEY-F2(`FE-REQ-054`)

- **기존 결함 수정** `f6587a53` — 로그인 화면(`RedirectSignedIn`)이 Redux 사용자(`USER`)로, 셸 미들웨어 표지 쿠키는 토큰으로 판단해 토큰 없이 `USER` 만 남은 브라우저는 들어올 때마다 로그인 화면이 비쳤다가 홈으로 갔다(사용자 보고 "여전히 localhost:3000 들어가면 로그인 창 갔다가 홈으로"). 판단을 토큰(`useHasAccessToken`) 하나로 · 토큰 없는 `USER` 는 복원(`useInitializeAuth`) 때 지운다 — 이 REQ 의 로그인 화면 판단이 바뀌었다(FR-61 "보호는 미들웨어 몫"은 그대로)
- 재현 · 확인(임시 사용자, 실 BFF · 서버): USER 만 남긴 상태 방문 2회 — 전 로그인 폼 → `/home` 2/2 · 후 로그인 화면 유지 2/2 + USER 지워짐. 토큰 있고 쿠키만 없는 상태 — 첫 방문 1회 비침(쿠키를 이때 단다) · 둘째부터 서버 307. 새 로그인 — 307 → `/home`, 로그인 폼 0


## 2026-11-05 — FE-REQ-013 FR-80 2단계 쿠키 세션

- FR-53 저장 위치가 **쿠키**가 됐다(머리 정정의 "아직 `localStorage`" 닫힘) · 갱신(FR-62)은 셸 Route Handler 로 · `RedirectSignedIn` 은 `useHasSession`(`721063fc`)
- 확인: check-types · lint · test · zone 4 빌드 · 훅 사후 실행 · 실스택 — `salt-microFe/requirements/reports/checklists/FE-REQ-013.md` 2026-11-05

## 2026-11-05 — 금융 팁 S2b(`MONEY-S2b-tips-quiz-diff`) 확인 2회차

- 몫: 세션 갱신 실패 뒤 로그인 이동(FR-62 후반)의 공개 경로 예외가 `isPublicPath`(접두) — 공개 금융 팁 글에서는 세션만 비우고 제자리 (`cf93acb1`)
- 검증: `@repo/core` 경계표 13(변이 — 정확히 같음 비교로 바꾸면 2 실패) · 모노레포 `check-types` · `lint` · `test`(core 184 · ui 46) · `test:layer-check` · zone 빌드 5(별도 worktree, main 과 나란히 — `/goals` 152 → 153 은 공용 청크 반올림 경계 · 페이지 3.35 kB 같음, 나머지 zone 무변화) · 실화면(만료 세션 → 제자리 · 실패 문구 → 다시 누르면 익명 채점 / 로그인 `/home` · `/goals` 탭 4 · `/login` 0)
- 미검증: 없음(이 몫 안)

## 2026-11-09 — 검색 모달 · 머리 내비(주인 `FE-REQ-066` · `067`)

- FR-80 정정(`?q=` 는 `/search` 로 연 모달만) · FR-83 칩마다 × · **결함 고침** 최근 검색 저장이 setState 업데이터 안이라 모달 언마운트로 사라졌다 → 바로 저장
- 검증은 주인 체크리스트(실화면 네 zone × 네 폭 · 모달 흐름 · axe 0 · 모노레포 검증 · zone 빌드 다섯 · 훅 사후 실행)

## 2026-11-10 — F018 걸침

  - `salt-microFe/packages/domain-invest/src/features/toggle-watchlist/ui/WatchlistStarButton.tsx` — 게스트 ★ → 로그인 링크(모든 ★ 자리 한 곳)
  - `salt-microFe/packages/web-shared/src/api/apiFetch.ts` — 401 → 게스트 발급 · 첫 호출 전 미리 받기 · WS 국내 구독 게스트 허용
  - `salt-microFe/packages/web-shared/src/api/refreshSession.ts` — 401 → 게스트 발급 · 첫 호출 전 미리 받기 · WS 국내 구독 게스트 허용

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)

## 2026-11-18 `text.tertiary` 토큰 변경 짝(`feat/f006-alerts-screen`, 파일만 걸침)

- `@repo/ui` 표 정렬 화살표 색을 `text.tertiary` → `neutral.500`(같은 옛 hex — 토큰이 바뀌어도 모양 그대로)
- zone 다섯 빌드 · 스크린샷 통과
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: `salt-microFe/requirements/reports/checklists/FE-REQ-047.md`

## 2026-11-20 파일만 걸침(`F019-s0-decision-slice.md`)

- 주석 · 문서의 RN REQ 참조 → `ADR-012`(RN 폐기 → 휴대폰 PWA `/m`). 동작 변경 0 — 타입 · 린트 · 레이어 훅 시험(차단 15 · 통과 11) 통과

## 2026-11-20 `FE-REQ-072` 가 걸침

- 표 호버 주석에서 기준 서비스 이름을 지웠다(사용자 2026-11-20 "토스 언급 지우고" — 이름 검사 `check-done.mjs` 6번 목록에 넣음). 값 · 동작 변경 0
- 미충족: 없음

## 2026-11-26 `FE-REQ-062` 걸침

- [x] 표 행 `transition: all` → 칸(`td`) 면 전환(`HOVER_TRANSITION`). 터치 기기 호버 판정(`hover: hover`) 그대로 — 실화면 1440 15화면 · 390 4화면 · 줄인 모션 — 측정은 `checklists/FE-REQ-062.md`
