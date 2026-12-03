# FE-REQ-010 (F000 UI) — 검증 체크리스트

- REQ: `requirements/specs/in-progress/FE-REQ-010-quote-table-ui.md`
- 브랜치: `feat/f000-watchlist-tab` → `feat/f000-invite-onboarding-slice` · 검증일: 2026-09-18
- 검증일: 2026-09-18
- 상태: **부분 완료** — 수리 9건에 이어 **초대 코드·온보딩 3스텝(FR-20~26·64)** 이 닫혔다
- **전 영역 통합 기록**: `requirements/reports/checklists/F000-watchlist-tab.md`
  (서버·BFF 와 함께 검증한 계약 실측, 번들, 명령 결과가 그쪽에 있다)

## 1. 수리 9건

| FR | 대상 | 결과 | 근거 |
|---|---|---|---|
| FR-1 | 관심 종목 탭 채우기 | **pass** | 탭 클릭 시 3행 렌더. 빈 화면 아님 |
| FR-2 | 하드코딩 시각 | **pass** | `"실시간 오늘 19:30 기준"` 제거 → WS 마지막 수신 시각. 미수신이면 "실시간 수신 대기 중" |
| FR-3 | 뉴스 프리뷰 실데이터 | **pass** | 실기사 제목·요약·출처·"55분 전". 테스트 문자열 렌더 0건 |
| FR-4 | 오타 | **pass** | 홈에 "20% 덜 썼어요" |
| FR-5 | 빈 "주식" 섹션 | **pass** | 비트코인 5,330,750원 +6.62% · 이더리움 4,093,200원 +6.59% · 합계 9,423,950원 |
| FR-6 | 터치 선택 | **pass** | 실시간 표 행에 `onClick` 추가(hover 유지) |
| FR-7 | 반응형 | **pass** | §3 |
| FR-8 | 차트 `period` | **pass** | `miniute` → `minute`. BFF·서버가 모르는 값을 422 로 거부 |
| FR-9 | 목표 저축 submit | **pass** | 제출 → 서버에 1건 생성(E2E). `console.log` 였다 |

## 2. 관심 종목 탭 (FR-30~35) · 뉴스 (FR-40~45) · 접근성 (FR-60~65)

| FR | 결과 | 근거 |
|---|---|---|
| FR-30 | **pass** | 종목명·심볼·현재가·변동률·자산군 배지·별(제거) |
| FR-31 | **pass** | `priceStale` 이면 "지연" 배지 (AAPL) |
| FR-32 | **pass** | 행 선택 → 우측 프리뷰 교체 |
| FR-33 | **pass** | 0건이면 "관심 종목이 없습니다 / 실시간 차트에서 별을 눌러 추가하세요" |
| FR-34 | **pass** | 실시간 탭 별과 **같은 쿼리 키**를 본다. 동기화 코드 0줄 |
| FR-35 | **pass** | 같은 `ChangeRateCell`·`PriceCell` |
| FR-40~45 | **pass** | 실데이터 · `imageUrl` null 이면 영역 미렌더 · 0건 문구 · 상대 시각 · 새 탭+`noopener` · 블록 구조 유지 |
| FR-60 | **pass** | Enter/Space 로 행 선택 (두 표 공통 헬퍼) |
| FR-61 | **pass** | `tabIndex=0` · `aria-selected` |
| FR-62 | **pass** | 손익 부호를 색 + `+`/`−` 문자 (홈 보유 요약) |
| FR-63 | **다르게 구현** | §4 |
| FR-64 | **해당 없음** | `ProgressStepper` 는 온보딩 화면과 함께 온다 |
| FR-65 | **pass** | `비트코인 관심 종목 제거` · `aria-pressed` |

## 3. 반응형 (FR-50~55) — 375 / 390 / 1440 실측

| 뷰포트 | `body` 가로 스크롤 | 배치 | 표 | 프리뷰 |
|---|---|---|---|---|
| 375 | **없음** | 세로 | 자체 스크롤 · 컬럼 5개 유지 · 종목명 한 줄 | 아래로 접힘 (숨김 아님) |
| 390 | **없음** | 세로 | 동일 | 아래로 접힘 |
| 1440 | **없음** | 2컬럼 | 스크롤 없음 | 우측 500px (기존과 동일) |

`maxHeight="800px"` 고정 → `viewport`(80vh). 1000px 높이에서 800px 이라 기존 화면에서 값이
같고 낮은 화면에서만 줄어든다.

## 4. 미충족 · 판단이 REQ와 다른 것

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| FR-20~26 초대 코드·온보딩 3스텝 화면 | 이 브랜치의 범위가 아니었다. `InviteCode` 스키마·서버 유스케이스가 선행이다 | `DB-REQ-001` + `SRV-REQ-008` FR-1~7 이 열릴 때 |
| **FR-63 을 `role="tablist"` 로 하지 않았다** | 이 버튼들은 탭이 아니다 — `tabpanel` 이 없고 화면을 바꾸지 않는다. `tablist` 면 스크린리더가 패널 전환을 기대한다. `role="group"`+`aria-pressed` 로 갔다 | REQ 문구를 고치거나 `SegmentedControl` 로 교체할 때 |
| 목표 **목표일 기본 1년** | 폼에 날짜 입력이 없는데 서버가 요구한다. 화면에 한 줄로 노출은 했지만 사용자가 고른 값이 아니다 | PM 이 기본값을 정하거나 폼에 입력을 추가할 때 |
| 목표 **카테고리 매핑 임시** | 화면 6종과 서버 6종이 짝이 맞지 않아 겹치는 셋만 옮기고 나머지는 `other` | `goal` 컨텍스트 이관 |
| 새 목표가 **홈 목록에 안 보인다** | 저장은 서버, 조회는 아직 MSW(`/api/v1/goals`) | `FE-REQ-012` |
| 관심 목록 조회가 **서버 컴포넌트가 아니다** | 토큰이 `localStorage` 라 서버가 읽을 수 없다 | `FE-REQ-013`. 읽는 자리는 `shared/api/authToken.ts` 하나 |
| 프리뷰 차트가 모바일에서 잘린다 | 생성 시점 폭으로 고정. **동작 확인된 변경 금지 코드** | F006 `FE-REQ-030` |
| `grep "faskdljf"·"덜 썻어요"·"miniute"` 이 0 이 아니다 | 셋 다 **무엇을 고쳤는지 설명하는 주석**에만 남아 있다. 렌더 코드에는 0건 | 유지 |

## 5. 명령·번들

`check-types` · `lint`(`--max-warnings 0`) · `build` · `pnpm test:layer-check`(차단 8 · 통과 5)
· `@repo/ui` 17건 — 전부 pass.

| Route | before | after | Δ |
|---|---|---|---|
| `/investments` | 125 kB | **125 kB** | 0 |
| `/home` | 135 kB | 136 kB | +1 |
| `/goals/addgoals` | 125 kB | 138 kB | +13 |
| 공통 청크 | 103 kB | 103 kB | 0 |

번들 회귀를 두 번 만들고 두 번 측정으로 잡았다(barrel · axios). 경위는 통합 체크리스트 §5.

## 6. 변경 금지 목록 확인

홈 목표 카드 · `AnalysisGraph` · `TipsApp` · 프로필 헤더 **그대로**. 실시간 테이블
5컬럼 · 필터 정렬5/순서2/기간7 · 별 아이콘 · 로고 · blink 2초 · `limit=100` · PC 2컬럼 **그대로**.
색 토큰(상승 `#FF2E55` / 하락 `#1677EE`) **그대로** — 표 선택 배경으로 들어갔던 브랜드
보라(`#E5DBFF`)는 팔레트 밖이라 **되돌렸다**. 표 hover 는 기준 증권 앱과 같은 `#F2F4F6` 이다.

## 7. 초대 코드 · 온보딩 3스텝 (2026-09-18, `feat/f000-invite-onboarding-slice`)

| FR | 내용 | 결과 | 근거 |
|---|---|---|---|
| FR-20 | 회원가입 화면을 초대 코드 화면으로 대체 | **pass** | **회원가입 화면은 구현된 적이 없었다** — `/signup` 은 `PUBLIC_PATHS` 에 경로만 있었다. 그 자리를 지우고 `/onboarding` 을 넣었다 |
| FR-21 | 3스텝(초대 · 계좌 연결 · 월 적립액), 그 외 질문 없음 | **pass** | `widgets/onboarding-flow`. 뒤 두 단계는 **안내만** |
| FR-22 · 64 | `ProgressStepper` · `aria-current="step"` | **pass** | `@repo/ui` `ProgressStepper` 가 현재 단계에만 준다 |
| FR-23 | 입력 중 `invite/check` · 상한 초과 미노출 | **pass** | 디바운스 400ms · 6자 게이트 · 코드별 캐시 키 |
| FR-24 | 실패 `reasonCode` 3종이 각각 다른 문구 | **pass** | `INVITE_REASON_MESSAGES`. 없는 코드는 다시 입력, 나머지 둘은 새 코드 요청 |
| FR-25 | 온보딩 미완료면 홈에 **카드 1개** | **pass** | `OnboardingCard`. `complete` 면 `null`. 로딩 중에도 렌더하지 않는다(레이아웃 흔들림) |
| FR-26 | 붙여넣기 · 자동 대문자화 · 공백 제거 | **pass** | `normalizeInviteCode` — 서버와 같은 규칙 |

## 8. 이 작업에서 고친 것 — 토큰이 저장되지 않고 있었다

`ACCESS_TOKEN_KEY` 를 **읽는 코드만 있고 쓰는 코드가 없었다.** `useSignIn` 은 `USER_KEY`
만 저장해서, 로그인에 성공해도 `authHeader()` 가 언제나 빈 객체였다. `/api/app/*` 를
부르는 화면(관심 목록 · 포트폴리오 요약 · 온보딩 상태)이 전부 401 이고 화면은 그것을
"데이터 없음"으로 그려서 **빌드·타입체크·lint 를 통과한 채 조용히 깨져 있었다.**

`shared/api/authToken.ts` 에 `writeSession` 을 두고 로그인·초대 수락이 같이 쓴다.
읽기와 쓰기가 한 파일이라 `FE-REQ-013`(쿠키 이관)이 그 파일 하나만 고치면 된다.

## 9. 번들 — 같은 회귀를 반복했다

새 호출 셋에 `axios` 를 써서 `/home` **166 kB** · `/onboarding` **146 kB** 였다. 두 화면
다 axios 를 쓰지 않던 곳이라 GET 하나에 라이브러리가 통째로 들어왔다. `apiFetch` 로
바꿔 **145 · 125 kB** 로 되돌렸다.

**`FE-REQ-009` 회고가 이미 두 번 적은 실수다.** 회고에 적는 것만으로는 다음 세션이 같은
선택을 막지 못한다 — lint 규칙이 될 후보다(`no-restricted-imports` 로 `axios` 를 특정
슬라이스 밖에서 막는 형태).

`/investments` 가 +8 kB 다. `entities/auth` barrel 이 새 쿼리 훅을 re-export 해서
`ProfileHeader` 만 쓰는 화면에도 딸려 오는 것으로 보인다. 예산(40 kB) 안이라 두고
`FE-REQ-013` 에서 다룬다.

## 10. 남은 것

| 항목 | 언제 닫히나 |
|---|---|
| **브라우저 화면 실측** — 온보딩 화면·홈 카드를 눈으로 보지 않았다 | 다음 작업의 첫 항목. 계약 12경우는 `curl` 로 확인했다 |
| 온보딩 2·3단계가 **안내만** 한다 | 연결 화면 F001 · 적립 설정 F003 |
| FR-63 `FilterTabs` 접근성 | §4 (판단 근거는 컴포넌트 주석) |

## 11. FR-53 개정 — 헤더만큼 페이지 스크롤 허용 (2026-09-22, `fix/investments-panel-height`)

사용자가 "높이를 더 늘려야" 한다고 했다. 900px 화면에서 표 · 프리뷰 상자가 505px 이라 표 8줄,
프리뷰는 차트 아래가 잘렸다. 395px 오프셋은 실측과 맞았으므로(상자 위 315 · 아래 80) 계산 오류가
아니라 **"페이지 스크롤 없음"이라는 조건 자체의 비용**이었다. 세 안(아래 여백만 · 스크롤 허용 ·
헤더 축소) 중 사용자가 스크롤 허용을 골랐다.

| 확인 | 결과 |
|---|---|
| 상자 높이 (Playwright) | 1920×1080 **940** · 1440×900 **760** · 1280×720 **580** · 1024×768 **628** |
| 끝까지 스크롤 | 필터 줄 y=29, 상자 아래 여백 80 — 한 화면 |
| 가로 넘침 | 0 (네 폭) · 375 세로 배치 그대로 |
| `tsc --noEmit` · `eslint src/widgets/market-board` | pass |
| 관심 종목 탭 | **실측 안 함** — 머지 전 확인 |
| `pnpm build` · 전체 lint | 안 돌림 — 머지 전 CI |


## FR-53 정정 — 상세에서 돌아오면 보드가 잘렸다 (2026-09-23)

표 + 패널 상자의 **높이는 뷰포트 기준**(`100dvh - 140px`)인데 **위치는 문서 기준**이었다. 페이지가
스크롤된 상태에서는 상자가 화면 밖으로 밀려 표 머리와 패널 위쪽이 사라진다. 상세에서 돌아올 때
브라우저가 스크롤을 복원하면 **항상** 그 상태가 됐다(사용자 보고 — "돌아가면 깨져").

상자를 화면에 붙였다(`position: sticky; top: 0`, 데스크톱만). 헤더는 스크롤로 밀려 올라가고 상자가
화면을 채운다 — 2026-09-22 에 정한 동작과 같고, 스크롤 위치가 어디든 같은 모습이 된다.

미검증: 모바일(768px 미만)은 세로 스택이라 이 경로를 타지 않는다. 실측은 데스크톱에서만 했다.


## 2026-09-23 — 홈: 목 제거 뒤 (`feat/fe-f004-coach-report`)

| 항목 | 판정 | 근거 |
|---|---|---|
| 보유 목록 종목 아이콘 | **pass** | `HoldingSummaryList` — `AssetIcon`(BFF `logoUrl`, 없으면 이니셜). 고정 데이터 실측 로고 2 · 이니셜 1 |
| 목표 목록 아이콘 | **부분** | 화면 6종에 있는 서버 분류(여행 · 첫 차 · 결혼)만 아이콘, 창업 · 창작 · 기타는 아이콘 없음(지어내지 않는다) |
| "지난주 대비 N% 덜 썼어요" | **삭제** | 서버에 지출 데이터 없음 |
| 홈 디자인(참고 화면 기준) | **미착수** | 프로필 동그라미 · 기본 파란 링크 "세금 마감 콕핏" 이 남아 있다 — 다음 슬라이스 |

## 2026-09-24 — 홈 "투자 분석" 블록 → `/investments`

사용자 요청. 블록 전체가 `next/link` — 안에 다른 링크 · 버튼이 없어서 감쌀 수 있다(생기면 머리 줄만 링크로 좁힌다).
Playwright: 블록 클릭 → `/investments`. 포커스 링 · 스크린 리더 이름("투자 분석 — 투자 화면으로 이동").

### 후속 (같은 날) — 패널 폭 회귀 · 셰브론 규칙

- **회귀**: 투자 블록을 링크로 감싸면서 패널이 줄었다 — 부모 `FlexBox` 가 `align: start` 라 링크가 내용 폭으로 줄었다. `width: 100%` 로 고침(실측 448px = 다른 카드와 같음, 뷰포트 480)
- **사용자 규칙 "각 패널의 페이지 이동은 셰브론 라이트"** → `shared/ui/NavChevron` 하나로 통일: 홈 투자 패널 머리 · 온보딩 "이어서 하기" · 세금 링크 · 투자 화면 "내 코치 리포트"(글자 "›" 를 아이콘으로 교체). 목표 패널의 "추가"는 **주 행동 버튼**이라 넣지 않았다
- 검증: `check-types` · `lint` · `layer-check` · Playwright 스크린샷(셰브론 3개 on `/home`)

## F011 슬라이스 6 — 국내 지수 · 투자자 순매수 (2026-10-26, 파일만 걸침)

| 항목 | 결과 |
|---|---|
| `MARKET_ENDPOINTS` · `marketQueryKeys` | 국내 키 2개 추가 — 기존 키 무변경 |
| 시장 레이아웃 CSS | 국내 지수 자리 74px — 코인 띠 자리(`summaryPlaceholder`) 무변경 |

미검증: 없음

## F011 슬라이스 6b (2026-10-27) — 파일만 걸침

`MARKET_ENDPOINTS` · `marketQueryKeys` 국내 호가 키 · `KrChangeText strong`(기본 false — 기존 자리 무변경). check-types · lint 통과. 미검증: 없음

## 2026-10-28 — F000 웹 API 에러 정규화 (파일만 걸침)

| 항목 | 결과 |
|---|---|
| `entities/market/api/endpoints.ts` | 프리뷰 차트 `period` 상수 → `ChartPeriod.Minute` |
| 검증 | check-types · lint · web · web-tax build · layer-check pass. 재시도 실측은 루트 `requirements/reports/checklists/F000-api-error-normalize.md` §2 |

미검증: 없음 — 판단 · 화면 무변경

## 2026-10-29 REQ 전수 조사

- 머리 정정 블록: 변경 금지 목록의 `AnalysisGraph` · `TipsApp` 은 코드에 없다 — 지출 그래프는 `7b2663a`(MSW 제거)로 삭제, 팁은 `widget / `SegmentedControl` 은 `@repo/ui` 에 있다(`3f67f12`, FE-REQ-044 B) — 쟁점은 `MarketFilterTabs` 를 교 / FR-73 · 81 목적지는 `/investments/[symbol]`(상세 라우트 있음) — Open Q 닫힘 / "현재 `constants/api.ts`"는 없다 — 문구는 `@repo/core/http`(웹 `shared/i18n` 재수출), period 는 `ChartP / 768px 미만은 `NarrowScreenNotice`(FE-REQ-043)가 대신 — FR-52 · 54 의 모바일 접기는 앱 웹뷰에만 해당 / 온보딩 ③은 "월 적립액"이 아니라 "첫 목표"(`widgets/onboarding-flow/model/messages.ts`, `d6342a1`)
## 2026-10-30 — 온보딩 초대 수락 전환 (`FE-REQ-044` P-40)

| 항목 | 확인 |
|---|---|
| 수락 → 다음 단계 | 실스택 390 앱 웹뷰 — "초대를 수락했어요" · 점 진행 · 단계 밀림(퇴장 15 · 진입 24프레임). 로딩 화면 깜빡임 0 |
| 비로그인 첫 진입 | 초대 단계 그대로(토큰 모를 때 로딩 — 무변경) |
| 끝 화면 | 거래 · 목표 뒤 완료 화면 |

## 2026-10-30 — F000 종목 검색 · 추적 자산 상한

| FR | 위치 | 확인(실화면) |
|---|---|---|
| FR-33 | `widgets/market-board/ui/WatchlistTab.tsx` 빈 상태 `action` | 코드 · 빌드(빈 상태 계정은 임시 사용자에 관심이 있어 화면 미표시 — 링크는 머리 링크와 같은 컴포넌트) |
| FR-37 | 같은 파일 표 위 카운터 | "추적 10 / 10" |
| FR-70 | `pages/search` · `app/search/page.tsx` · `MarketBoard` 머리 링크 | `/investments` → `/search` |
| FR-71 | `features/search-asset` | 자동 포커스 · "삼성" 타이핑 요청 1번 |
| FR-72 · 73 | `entities/market/ui/AssetSearchTable.tsx` | 보유 배지 · 행 클릭 → `/investments/000660` |
| FR-74 · 75 | `WatchlistStarButton` `held` · `onTrackedLimit` | 보유 ★ 비활성 · 인라인 안내 · 9/10 → 10/10 |
| FR-76 | 최근 검색 칩 · 빈 검색어 추적 목록 | 칩 "하이닉스" · 추적 12행 |
| FR-77 | 위젯 칩 | "비트" → 전체 · 크립토 · 국내주식, "btc" → 칩 없음 |
| FR-78 | `type=search`(searchbox) · `aria-live` 결과 수 · `aria-pressed` | 역할 이름으로 찾음 |
| FR-103 검색 | 첫 요청 스켈레톤 · 이후 이전 결과 + 스피너 · 실패 다시 시도 · 0건 한 줄 | 1.5초 지연 · 500 · "zzzzq" |

check-types · lint · layer-check · 훅 · web · web-tax build(`/search` 156 kB · `/investments` 153 kB 그대로). 실검증 · 실화면 상세는 루트 `requirements/reports/checklists/F000-asset-search.md` §2

미검증: FR-33 빈 상태 화면 — 임시 사용자에 관심을 비운 경우를 안 찍었다(링크 코드는 머리 링크와 같다). 닫히는 때: 다음 관심 종목 탭 작업 또는 `QA-001`

## 2026-10-30 — F004 슬라이스 18 설정 화면

- 파일만 걸침: `ROUTES.settings` 한 줄. 프로필 메뉴 → `/settings` 이동 실화면 확인(홈에서). 미검증 · 범위 밖: 없음

## 2026-10-30 — F004 슬라이스 19 차트 1주 탭

- 파일만 걸침 — `messages.ts` 기간 이름 `1w`. 서버 주석의 잘못된 인용(FR-50 · 51) 정정
- 미검증 · 범위 밖: 없음

## F008 슬라이스 24 국내 증시 일정 (2026-11-02)

- 변경: 시장 엔드포인트 · 쿼리 키에 국내 일정 · 시장 보드 레이아웃 css 에 일정 자리(44) — 같은 파일
- 검증: check-types · lint · build
- 미검증 · 범위 밖: 없음(슬라이스 2단계는 `FC-REQ-021` · `FE-REQ-046` 표)

## 국내 탭 요약 띠 (F011, 2026-11-02)

- 변경: 파일만 걸침 — `entities/market/api/endpoints.ts` · `queryKeys.ts`(국내 요약 · 지수/일정 삭제) · `model/messages.ts`(요약 문구 기준별) · `widgets/market-board/ui/MarketBoardLayout.css.ts`(옛 지수 · 일정 자리 스타일 삭제)
- 검증: `check-types` · `lint` · `test`(core 55 · ui 43) · `test:layer-check` · 훅 사후 실행 exit 0 · `web`(154 · 137 kB) · `web-tax` 빌드 · 실화면 3000 국내 · 코인 탭
- 미검증 · 범위 밖: 없음

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`) · 투자 코치 설정 `/settings` → `/coach/settings`(셸 `/settings` 는 링크 목록)(`08a3aabf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 24개(경로 이동 내용 무변경 12 · 수정 12 · 추가 0 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2


- 2026-11-02 후속(`c5ec66ed`): 홈에서 빠진 보유 목록을 코치 리포트 맨 위 "내 보유"로(사용자 결정) — 실화면 숨김 끔 손익률 · 켬 숨김 + 물음 줄 · 넘침 0

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 앱 내비게이션

- 홈 페이지가 놓던 `ProfileMenu` 를 지웠다 — 머리 프로필은 zone 공용 `AppShell` 머리 한 자리(`e0bce695`). 홈 화면 내용 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행 · Storybook · 실화면(5화면 × 5폭 · 앱 웹뷰 · WebKit) — `salt-microFe/requirements/reports/checklists/FE-REQ-054.md` §2

## 2026-11-03 — MONEY-S1a 저축 서비스 첫 판 · 저축 zone 첫 화면

- 이 REQ 에 걸린 몫(`c60f5bfb`): 셸 `store.ts` 에서 `goal` 가지 삭제 · 셸 목표 엔티티 · 기능 · 페이지 삭제(`domain-savings` 로)
- 확인: Kotlin `./gradlew check` 56(저축 종단 10 · 경계 8 · 플랫폼 14 · 도메인 15 · 커널 9) · bootJar 로컬 운영 DB 기동 · 서버 build · lint · test 936 · test:layer-check · BFF build · test 351 · 모노레포 check-types · lint · test(core 83 · ui 43) · zone 5 운영 빌드 · 훅 사후 실행 · 실스택(BFF 4001 → Kotlin 4010 → 로컬 DB) · 실화면 3화면 × 4폭(1024 · 1280 · 1440 · 1600) 넘침 0 · 콘솔 오류 0 — 루트 `requirements/reports/checklists/MONEY-S1a-savings-calculator.md`

## 2026-11-04 — 가계부 S1a(`MONEY-S1-household-entry`)

- [x] zone 5 운영 빌드

## 2026-11-04 — 가계부 S1b

- [x] `ROUTES.householdRecurring` — zone 5 빌드(공용 `web-shared` 를 모두 소비) 통과

## 2026-11-04 — 가계부 S1d(`MONEY-S1d-household-challenge`)

- [x] `ROUTES.householdChallenges` — 가계부 첫 화면 머리 링크 · 챌린지 화면 뒤로 링크가 같은 값

## 2026-11-05 — 가계부 S1g(`MONEY-S1g-household-story`)

- [x] `ROUTES.householdStory` — 가계부 머리 링크 · 카드 아래 "올해 이야기 보기"가 같은 값(경로 조각 인코딩)

## 2026-11-05 — 가계부 S1h(`MONEY-S1h-household-revolving-people`)

- [x] `ROUTES.householdRevolving`(`/household/revolving`) · `ROUTES.householdPeople`(`/household/people`) — 가계부 머리 · 월 띠 · 뒤로 링크가 이것만 쓴다


## 2026-11-05 — FE-REQ-013 FR-80 2단계 쿠키 세션

- 파일만 걸침 — `apps/web/src/widgets/onboarding-flow/ui/OnboardingFlow.tsx` `packages/domain-invest/src/entities/market/api/marketApi.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- 확인: check-types · lint · test · zone 4 빌드 · 훅 사후 실행 · 실스택 — `salt-microFe/requirements/reports/checklists/FE-REQ-013.md` 2026-11-05


## 2026-11-05 — FE-REQ-013 FR-80 2단계 확인 단계(주석 정정)

- FE-REQ-013 FR-80 2단계 확인 단계: 이 REQ 가 주인인 화면 파일의 낡은 이유 주석("토큰이 `localStorage` 라 클라이언트")에 정정 문장(`95829941`, 주석만 · 동작 0). 서버 조회 이관은 `FE-REQ-013` FR-81(국내 주식은 약관상 대상 아님). 루트 `requirements/specs/done/F000-cookie-session-slice.md`
- 확인: lint · check-types(web · domain-invest) · 훅 사후 실행 · 실화면(해당 화면 200 · 401 미해결 0 · 수화 오류 0)

## 2026-11-05 — 금융 팁 S2a(`MONEY-S2a-tips-content`)

- 몫: `ROUTES.tips` · `ROUTES.tip(slug)` — 금융 팁 zone 경로. 기존 경로 무변경
- 검증: 슬라이스 검증 그대로(`requirements/reports/checklists/MONEY-S2a-tips-content.md`) — 이 REQ 의 수용 기준은 바뀌지 않았다
- 미검증: 없음(이 몫 안)

## 2026-11-05 — 금융 팁 S2b(`MONEY-S2b-tips-quiz-diff`)

- 몫: `ROUTES.tipCards`(`/tips/cards`) — 기존 경로 무변경
- 검증: 슬라이스 검증 그대로(`requirements/reports/checklists/MONEY-S2b-tips-quiz-diff.md`) — 이 REQ 의 수용 기준은 바뀌지 않았다
- 미검증: 없음(이 몫 안)

## 2026-11-06 — 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`)

- `widgets/onboarding-flow` 새로 · 실화면 네 길 · 로그아웃 초대 · axe 0 · 넘침 0

## 2026-11-06 — 서버 S3a 확인 2회차

- 다시 돌림(마지막 코드 커밋 `698da12b` 기준): `./gradlew check`(저축 `/goals/exists` 삭제 뒤 처음 — app 91 · 서비스 159, 실패 0) · FE `check-types` · `lint` · `test` · `test:layer-check` · springdoc 에 identity 경로 넷 · 저축 `/goals/exists` 0 · Express 옛 `/api/onboarding/status` 404
- 실패 · 만료 경로(Playwright `route` · 만료 토큰, 셸 3001 — 3000 은 사용자 회사 작업): 불러오기 500 → 재시도 뒤 "불러오지 못했어요" · 고르기 500 → 문구 · 끝내기 500 → 문구 + 이동 안 함 · 배치 저장 500 → 토글 되돌림 + 문구 · 만료 세션 `/settings` · `/home` → 로그인 · 새 홈 카드 패널 axe 0
- **결함 1** — 만료 세션으로 `/onboarding`(공개 경로)을 열면 "불러오는 중"에 머물렀다: 조회가 일반 `Error` 를 던져 401 도 재시도 대상. `readApiError` + 401 = 세션 없음 → 초대 단계 `698da12b`. 같은 원인 grep — 초대 확인(`acceptInviteApi.check`)도 일반 `Error` 지만 `retry: false` 라 결함 아님

## 2026-11-06 — F016 단계 B(파일 걸침)

- `entities/market/api/endpoints.ts`(머리에 이 REQ)에 국내 경로 둘(`krNews` · `krIntradayFlows`, `FE-REQ-063`). 기존 경로 무변경
- 검증: 영역 전체(서버 build · lint · test 981 · BFF test 421 · FE check-types · lint · test) 통과 — 체크리스트 `requirements/reports/checklists/F016-B-kr-news-flows.md`
- 미검증 · 범위 밖: 없음(이 REQ 몫 무변경)

## 2026-11-09 — F016 단계 C

| 항목 | 결과 |
|---|---|
| 시세 엔드포인트 둘(`krWhyMoved` · `cryptoWhyMoved`) · 시장 개요 행 `moveCard` 타입(F016 단계 C) | 반영 · 영역 검증 전체 통과 |

루트 체크리스트 `requirements/reports/checklists/F016-C-move-split-facts.md`

## 2026-11-09 — 기사 본문(주인 `SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068`)

- `MARKET_ENDPOINTS` 본문 경로 둘 · `marketQueryKeys.articleBody` — 검증은 주인 체크리스트(서버 1031 · BFF 430 · 실화면 1440 · 훅 사후 실행)

## 2026-11-09 — 검색 모달 · 머리 내비(주인 `FE-REQ-066` · `067`)

- FR-70 · 72 · 76 정정 — 검색은 모달(머리 칸 · `/`), 결과는 줄(격자), 빈 검색어 첫 화면은 최근 + 거래대금 상위. 검색 문구(`SEARCH_MESSAGES`) 더함 · `AssetSearchTable` 삭제
- 검증은 주인 체크리스트(실화면 네 zone × 네 폭 · 모달 흐름 · axe 0 · 모노레포 검증 · zone 빌드 다섯 · 훅 사후 실행)

## 2026-11-09 — 확인 2회차 `6a062b24`

- FR-72 `보유` 배지 퇴행 고침 — 실화면(검색 응답 `isHeld` 를 Playwright route 로) 보유 줄 1 · axe 0

## 2026-11-10 — 검색 모달 2단계(주인 `FE-REQ-066` FR-8 · `SRV-REQ-055` · `BFF-REQ-054`)

- `entities/market/api/endpoints.ts` 경로 셋 — 실화면 확인은 `FE-REQ-066` 체크리스트
- 루트 체크리스트 `requirements/reports/checklists/FE-066-067-search-header.md`

## 2026-11-10 — 뉴스 모달 새로고침(주인 `FE-REQ-065`)

- 파일만 걸침 — 실화면 확인은 `FE-REQ-065` 체크리스트

## 2026-11-10 — 투자 머리 메뉴(주인 `FE-REQ-069`, `29b9a212`)

- 확인은 `FE-REQ-069` 체크리스트(본문 자산군 탭 없음 · 코인 ↔ 주식 · 뒤로가기)

## 2026-11-10 — F018 걸침

  - `salt-microFe/packages/domain-invest/src/entities/market/model/messages.ts` — 유리막 칸 이름 · 안 쓰게 된 "로그인하면 …" 문구 정리
  - `salt-microFe/packages/domain-invest/src/widgets/asset-search/ui/AssetSearchDialog.tsx` — 게스트 검색 결과 대기 결함(꺼진 관심 조회 `isPending`) 고침 · 주석 정정
  - `salt-microFe/packages/domain-invest/src/widgets/market-board/ui/WatchlistTab.tsx` — 사람 · AI 칸 유리막(`SignInRequired`)

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)

## 2026-11-17 — F017 v4 순서 6 화면 정리(파일만 걸침)

- 시장 미리보기의 심리 · 스마트 머니 조회 경로(`intelligencePreview`)를 지움 — 온도계 · 스마트 머니 화면 삭제(F017 v4 순서 6 · `FE-REQ-064` FR-12)
- 확인: `pnpm check-types` · `lint` · `test` 통과 · 투자 zone 운영 빌드 · 실화면 1440 · 390 · 360(임시 사용자 실로그인) — 본문 `FE-REQ-064` 체크리스트 같은 날 절
- 미검증: 없음(이 REQ 몫)

## 2026-11-18 F006 포지션 1단계(`feat/f006-position-overview`)

- 390 앱 웹뷰 실화면에서 이름 한 줄 · 금액 아랫줄 — pass
- 미충족: 없음(이 REQ 몫)
- 근거: 루트 체크리스트 `requirements/reports/checklists/F006-position-overview.md`

## 2026-11-18 글자색 대비 짝(`feat/f006-alerts-screen`, 파일만 걸침)

- 필터 탭 미선택 글자 `text.tertiary` — axe 위반 0(사람 장부 · 코치 설정)
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: `salt-microFe/requirements/reports/checklists/FE-REQ-047.md`

## 2026-11-19 파일만 걸침(`WEB-perf-req-close-slice.md`)

- 청크 차단 실측: 거래 시트 · 뉴스 창 — 실패해도 화면 그대로 · 한 줄 · 다시 누르면 다시 받음(pass)

## 2026-11-19 `FE-REQ-047` 데스크톱 틀이 걸침

- 시세 화면 머리 · 표 탭 — 제목 18/700 h1 · 위 빈칸 제거 · 표 탭 `?tab=` 주소 · 뒤로 스크롤 복원. 표 · 세그먼트 필터(변경 금지)는 그대로
- 확인은 `FE-REQ-047` 체크리스트 2026-11-19 절(실화면 1440 · 900 · 390 앱 UA · 영역 검증 · zone 다섯 빌드)

## 2026-11-20 `FE-REQ-060` 4단계 앱 웹뷰가 걸침

- [x] 앱 웹뷰 390 — 배너 한 줄 · 누르면 `/onboarding` · 닫기 44 · 이번 방문 동안 숨김

## 2026-11-20 시세 등락 기준 걸침

- [x] 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0 — 확인은 `salt-microFe` 짝 REQ 체크리스트(`SRV-REQ-061` · `FE-REQ-075`)

## 2026-11-26 `FE-REQ-062` 걸침

- [x] `FilterTabs` 고른 면이 새 칸으로 미끄러진다(세 변형 — `useSlidingIndicator`). 투자 표 필터 `segmented` 끝 모양 · 크기 그대로(변경 금지 목록) — 실화면 1440 15화면 · 390 4화면 · 줄인 모션 — 측정은 `checklists/FE-REQ-062.md`

## 2026-12-03 — 내 보유 합계 없음(주인 `BFF-REQ-149`)

- [x] `InvestmentSummary` — `totalKrw` 가 `null` 이면 `-`, 수면 굴리는 합계. 실화면 1440 `/portfolio`(임시 사용자 · 요약 응답만 `route` 로 바꿈) `합계 -` · `합계 1,234,567 원` · 콘솔 오류 0. 검증은 주인 체크리스트
