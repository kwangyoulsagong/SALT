# FE-REQ-044 체크리스트 — 그래픽 · 모션 · 마이크로 인터랙션 (A · B · C 단계, 2026-09-30)

- REQ: `salt-microFe/requirements/specs/done/FE-REQ-044-motion-defaults-ui.md`
- 규칙: `salt-microFe/.claude/rules/motion.md`
- 브랜치: `feat/fe-motion-system`

## 기반

| FR | 위치 | 결과 |
|---|---|---|
| FR-1 모션 토큰 | `@repo/tokens` `motion` · `colors.graphic` / `@repo/ui` `vars.motion`(문자열) · `@repo/ui/motion` `ease` · `springs` · `durations` | 컴포넌트 안 길이 · 이징 숫자 0(`fall` 이징도 토큰으로 올렸다). 예외: 온보딩 밀림 거리 24px · 목표 완료 대기 1600ms 는 슬라이스 상수 |
| FR-2 라이브러리 | `framer-motion` 12.43 · `m` 만 | `motion/react` · `motion` 컴포넌트 import 를 web · ui ESLint `no-restricted-imports` 로 막았다 |
| FR-3 줄인 모션 | `MotionProvider`(`MotionConfig reducedMotion="user"`) · `StatusGraphic` progress 는 줄인 모션이면 투명도 깜빡임 · `ProgressStepper` CSS `prefers-reduced-motion` | 에뮬레이션(`reducedMotion: reduce`) 실측: 칩 누름 `scale none` · 시트 60ms 에 닫힘 · 404 캔들 `transform none`. 숫자 굴리기만 코드(아래 미검증) |
| FR-4 성능 | 그래픽 전부 `transform` · `opacity` · `pathLength` · 인라인 SVG | 첫 로드 JS 는 아래 §번들 |
| FR-5 SSR 마지막 프레임 | `usePlayAfterMount` + `initial={false}` → 마운트 뒤 `key` 로 재생 | `curl /` · `/nope` 서버 HTML 에 그래픽 SVG 가 들어 있다. 하이드레이션 경고 0 |

## 상태 그래픽 · 장면 · 배치 (A 단계)

| # | 위치 | 결과 |
|---|---|---|
| FR-10~12 | `@repo/ui/statusGraphic` · `@repo/ui/statusLine` · `EmptyState iconFrame="none"` | Storybook 5종 × 3크기. 250ms 프레임에 움직이는 중 · 3s 에 끝 프레임 |
| FR-20~22 | `@repo/ui/illustration` 6장면 | 350ms 프레임: 저울 기울어짐 · 장부 줄 채우는 중. 3s: 전부 끝 프레임. 문구 없음 |
| P-1 거래 기록 | `features/record-transaction` `RecordTradeCard` | "거래 기록이 등록됐어요" + 체크(저장마다 `key` 로 재생). 계획 저장 실패는 `error`. **화면 실측 안 함**(BFF 필요) |
| P-2 목표 추가 | `features/add-goal` | 실측(Playwright route): 제출 → 체크 lg 가 튀며 그려짐(120ms 대시 0 → 1.3s 1) → 1.6s 뒤 `/home`. [홈으로]로 바로 이동 가능 |
| P-3 초대 수락 | `widgets/onboarding-flow` `onAccepted` → 다음 단계 위 한 줄 | **실측 안 함**(초대 수락 · 상태 조회 둘 다 BFF) |
| P-4 온보딩 끝 | 같은 위젯 — `EmptyState` + success lg | 실측 안 함(같은 사유) |
| P-10 목표 목록 | `entities/goal` `GoalList` · `GoalSummary` | 빈 배열 → 과녁 장면 + "아직 목표가 없어요". "Loading..." · "Error loading goals"(영문) → 스켈레톤 · `StatusLine error` |
| P-11 보유 | `entities/portfolio` `HoldingSummaryList` · `InvestmentSummary` | 빈 = `empty` · 로그인 필요 = `blocked` · 실패 = `error` |
| P-12 관심 종목 없음 | `widgets/market-board` `WatchlistTab` | 기존 `EmptyState` 에 `empty` 그래픽 |
| P-13 코치 리포트 | `widgets/coach-console` `CoachReport` | 리포트 없음 → 말풍선 장면. 추천 없음 `empty` · 블록 실패 `error` · 로그아웃 `blocked` |
| P-14 블록 오류 | `shared/ui/SectionBoundary` | 인라인 하드코딩 색 → 토큰 css. 실패 `error` · 로딩 `progress` |
| P-15 404 | `app/not-found.tsx` → `pages/not-found`(레지스트리 추가) | 실측: `/nope` 캔들 장면 + "찾는 화면이 없어요" + [투자 화면으로]. 캔들 scaleY 1.035 → 0.96 → none(스프링) |
| P-20 온보딩 머리 | 단계별 `coachBubble` · `ledger` · `coinPouch` | 실측(로그아웃 = 초대 단계): 말풍선 장면 · 카드 폭 100% |
| P-21 로그인 | `pages/login` | 실측: 브랜드 아래 동전 주머니 |
| P-35 진행 막대 | `@repo/ui` `ProgressStepper` 연결선 `::after scaleX` · 현재 표식 1.08 | 코드만. 단계 전환 실측 안 함(BFF) |
| P-40 단계 밀림 | `AnimatePresence mode="wait"` ±24px | 코드만(같은 사유) |

## 번들 (첫 로드 JS, `next build`)

| 경로 | main | 1차(`motion/react`) | 최종(`framer-motion` `m` + 동적 LazyMotion) |
|---|---|---|---|
| `/` | 127 kB | 172 | **148** (+21) |
| `/home` | 150 | 200 | **175** (+25) |
| `/investments` | 132 | 177 | **152** (+20) |
| `/investments/[symbol]` | 115 | 160 | **135** (+20) |
| `/coach/report` | 110 | 154 | **130** (+20) |
| `/onboarding` | 126 | 175 | **151** (+25) |
| `/goals/addgoals` | 142 | 190 | **166** (+24) |

예산 +40 kB(`streaming-ssr.md` §7) 안. 1차는 `motion/react` 가 `import * as fm` 으로 다시 내보내 드래그 · 레이아웃까지 실렸다(청크 39 kB gz 에 `drag` 17 · `layoutId` 18회). 남은 +20 kB 는 `m` · `MotionConfig` 런타임 — 루트에 둔 대가다.

## 검증

- `pnpm check-types` 5/5 · `pnpm lint` 5/5 · `pnpm test` core 28 · ui 43 · `pnpm test:layer-check` 차단 8 · 통과 5
- `pnpm --filter web build` · `pnpm --filter web-tax build` · `pnpm --filter @repo/ui build-storybook` 성공
- 참고 서비스 이름 grep 0건(REQ · 규칙 · 코드 · 커밋)

## B 단계 — 마이크로 인터랙션

| # | 위치 | 결과 |
|---|---|---|
| P-30 누름 | `styles/press.ts`(독립 속성 `scale`) → `Chip` · `TextButton` · `Keypad` · `FilterTabs` · `SegmentedControl` · `Toggle` · `Tabs` | 실측(Storybook): 칩 누르는 동안 `scale 0.97`. 줄인 모션 `none`. `Button` 은 기존 `translateY(1px)` 유지(이전 결정) |
| P-31 미끄러짐 | `Motion/useSlidingIndicator` → `Tabs` 밑줄 · `SegmentedControl` 흰 알약 | 실측: 알약 x 2 → 5.9(80ms) → 44px · 밑줄 0 → 7.1 → 156px. 측정 전(서버 HTML)엔 항목 자신의 선택 스타일 |
| P-32 퇴장 | `Motion/usePresence` → `BottomSheet` · `Modal`(`Dialog` 포함) | 실측: Esc 뒤 80ms 에도 dialog 1개(퇴장 중) → 480ms 0개. 줄인 모션이면 60ms 에 0개. 잠금 · 포커스 가두기는 닫는 순간 풀린다 |
| P-33 별 | `StarIcon` + `useChangedAfterMount` | 켜는 순간에만 튄다. 처음부터 켜진 별은 가만히 — 앱 화면 실측 안 함(관심 종목은 로그인 필요) |
| P-34 체크 | `Checkbox` | 실측: 처음 켜진 두 개 `animation none`, 누른 것만 pop |
| P-36 숫자 | `useRolledNumber` · `NumberText animate` → 홈 보유 합계 | 코드만(보유 조회 BFF 필요). 목표 모은 돈은 서버 포맷 문자열이라 굴리지 않는다 |
| P-37 시세 | `@repo/ui/tickFlash` → `PriceCell` · `MarketSummaryCard` 현재가 | 실측(Storybook LiveTicks): 오르면 `upLight` 면 · `opacity` 만. 등락률 칸 깜빡임(0.8s)은 성능 규칙상 변경 금지라 그대로 |
| P-38 실시간 점 | `market-board` `RealtimeAsOf` | 연결 중에만 숨쉬기. 줄인 모션이면 느려진다. 실측 안 함(WS 필요) |
| P-5 저장 결과 | `set-risk-budget` · `confirm-outcome-tags` → `StatusLine` | 코드만(BFF 필요) |
| P-6 분석 완료 | `explain-symbol` `ExplainCard` 헤더 | 스트림 `done` · AI 생성일 때 "분석이 완료됐어요". 규칙 기반 대체면 안 뜬다. 코드만(SSE 필요) |
| P-16 막힘 | `entities/coach` `BlockedNotice` | **유지 — 설계 결정**(오류처럼 보이면 안 되는 정상 상태 · 정보 아이콘). 자물쇠 그래픽을 달지 않았다 |
| P-22 · 23 | 홈 온보딩 카드 · 목표 추가 머리 | 목표 추가 실측: 과녁 장면. 옛 `marginTop: 15%`(폭 기준 빈칸, FSD 이관 때 옮겨 온 값)를 24px 로 — 둘 다 두면 하단 고정 버튼이 안내를 가렸다 |

- 번들: A 단계와 같음(`/onboarding` 151 → 152 kB, 나머지 ±0)
- axe(`/` · `/onboarding` · `/nope` · `/goals/addgoals`, API 차단): 이번 변경분 0건. 첫 실측에서 404 가 `main` 중복 · `h1` 없음 → `div` + 제목 `h1` 로 고쳐 0건
- 기존 위반(이번 변경 밖, 색은 이전 결정이라 건드리지 않음): `/onboarding` 단계 라벨 · 입력 라벨 대비 6 · `/goals/addgoals` 뒤로 버튼 이름 없음(critical) · 안내 문구 대비 1 · 두 화면 `page-has-heading-one`
- 검증: check-types 5/5 · lint 5/5 · test 71 · layer-check · web · web-tax · build-storybook

## C 단계 — 남은 한 줄 · 등장 · 퇴장

| # | 위치 | 결과 |
|---|---|---|
| P-17 오류 한 줄 | 코치 판단 · 구간 · 예측 · 사건 · 쏠림 · 수익/거래 계획 · 사이즈 계산 · 리포트 패널 5 · 추천 카드 · 상세 차트 · 시세 표 · 관심 종목 (22곳, `StatusLine error`) | 코드 · lint. 앱 실측: `/coach/report`(API 차단)에서 axe 0 |
| P-18 빈 한 줄 | 청산 기록 · 수익 플랜 · 청산 플랜 · 시나리오 · 사건 · 쏠림 반응 · 채점 표본 · 미러 · 구간 제외 사유(`empty`) · 관심 종목 로그인(`blocked`) | "제공하지 않음 · 표본 적음"은 오류가 아니라 `empty`. 투자 화면 요약 띠(한 줄 높이)는 제외 |
| P-19 표 로딩 | `RealtimeMarketTable` · `WatchlistTab` | 문장 → 행 스켈레톤 8줄(`role="status"`) |
| P-39 차례 등장 | `@repo/ui/enterReveal`(`.css.ts`) → `Card` · 앱 `shared/ui/surface` `panel` | 실측 `/home`: 카드 `animation-delay` 0s → 0.04s(형제 차례). CSS 라 스트리밍으로 늦게 들어온 블록도 같은 등장 |
| FR-35 토스트 퇴장 | `ToastProvider` `leaving` → `toastLeavingStyles` 뒤 제거 | 코드만(앱에 토스트 쓰는 화면 없음) |
| 기존 애니메이션 토큰화 | 예측 팬차트 · 상세 가격 틱 · 예측 카드 · 해설 카드 5곳 | 값이 토큰과 같은 것만(900 · 400 · 240ms). 다른 값은 이전 결정이라 유지 |
| 줄인 모션 — 장면 | `/nope` 캔들 | 에뮬레이션: 60 · 150 · 1500ms 모두 `transform none`(이동 없음) |

### axe (API 차단, 7경로)

| 경로 | 결과 |
|---|---|
| `/` · `/coach/report` · `/nope` | 0 |
| `/onboarding` · `/goals/addgoals` | moderate `page-has-heading-one` 만(기존) |
| `/home` · `/investments` | serious 대비 3(기존 — 홈 절약 팁 문구 · 투자 화면 "내 코치 리포트" 링크 #8B95A1) · moderate `heading-order` |

- 이번에 고친 기존 위반(사용자 승인 2026-09-30, `c651c1c` · C 커밋): 단계 라벨 · 입력 라벨 대비, 목표 추가 안내 `subtle`, 뒤로 버튼 이름(critical), 로그아웃 상태 프로필 버튼 이름(critical)
- 이번 변경이 만든 위반 1건을 잡아 고침: 목표 목록 로딩 `div` 에 `aria-label` 만 있고 역할이 없었다 → `role="status"`
- 번들: B 단계와 같음(`/investments` 152 → 153 kB)
- 검증: check-types 5/5 · lint 5/5 · test 71 · layer-check · web · web-tax · build-storybook

## Chrome QA — 로컬 풀스택 · 로그인 상태 (2026-09-30)

서버 4000 · BFF 4001/4002 · web dev 3000, 기존 로그인 세션. 모바일 화면(홈 · 온보딩 · 목표 추가 · 404)은 420 폭 + `data-embed="app"`(앱 웹뷰와 같게), PC 화면은 1512 폭.

| 항목 | 결과 |
|---|---|
| 사용자 지적 "디자인 구리다" · "다 깨져 있다" | 온보딩을 모바일 한 열로 다시 짰다 — 점 진행 표시 · 두 줄 제목(둘째 줄 강조) · 설명 · 큰 장면 · 하단 고정 버튼(`BottomCTA`). 홈 온보딩 카드 좌우 여백 · 아래 간격 0 → 다른 카드와 같게. 빈 목표 카드 위아래 48 → 16. 404 흰 영역 70vh → 100dvh |
| 온보딩 하이드레이션 불일치(기존 버그) | `useOnboardingStatus` 가 렌더 중 `localStorage` 를 읽어 서버(토큰 없음) · 클라이언트(있음)가 달랐다 → `useHasAccessToken`(서버 · 하이드레이션 `null`). 재방문 콘솔 오류 0 |
| 홈 | 온보딩 카드 장부 장면 · 빈 목표 과녁 · 보유 없음 `StatusLine` 정상 |
| 투자 화면 | 가격 깜빡임 8초 24회 동작 확인 → **사용자 결정으로 뺐다**("가격에는 안 해도 될 듯") · 연결 점 숨쉬기 · 탭 밑줄 130 → 126 → 109 → 57 → 15 → 0(40ms 간격). 첫 전환 한 번은 바로 도착 — 첫 측정 뒤 레이아웃이 바뀐 것으로 보인다(재현 안 됨) |
| 종목 상세 | 관심 종목 별: 끌 때 가만히, 켤 때만 pop(원래 상태로 되돌림) |
| 코치 리포트 | 상태 줄(추천 없음 등) 정상 · 콘솔 오류 0 |
| P-6 "분석이 완료됐어요" | 사용자 승인으로 **잠깐 열고 되돌림** — `npm run judgments:seed` + 서버 `JUDGMENT_COUNT_SYNTHETIC=true`(코드 · `.env` 무변경) → 장기 판정 열림 → 해설 요청(Gemini 1회). 첫 구현(헤더 줄에 계속)은 사용자 지적으로 `StatusToast` 로: 스트림 끝 2.6s 에 떠 5.2s 에 사라짐. 끝나고 `judgments:seed:clear`(395 · 240행) · 플래그 없이 재기동 |
| P-1 거래 기록 저장 | 사용자 승인으로 테스트 거래(BTC 0.0001 × 1.13억) 두 번 넣고 서버 `DELETE /api/portfolio/transactions/:id` 로 삭제 — 거래 0 · 보유 0 복구. 패널 위 알림 약 2s 뒤 사라짐 · 버튼 아래 줄 남음 |
| 관찰(이번 범위 밖) | AI 해설 문장에 "분할 매수 등 신중한 접근이 필요해 보입니다"류 표현 — 명령형 매매 지시 기준(마스터 인덱스 §6-4)과 겹치는지 서버 문장 검사 확인 필요 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| ~~P-3 · 4 · 5 · 35 · 36 · 40 앱 화면 실측~~ | **2026-10-30 닫힘** — 확인용 초대 코드 · 임시 계정으로 전부 확인(아래 절). P-40 은 결함을 찾아 고침 | — |
| ~~줄인 모션 — 숫자 굴리기~~ | **2026-10-30 닫힘** — 줄인 모션에서 바로 바뀜(아래 절) | — |
| 남은 기존 axe 대비 3건(홈 절약 팁 · "내 코치 리포트" 링크) · 제목 순서 | 이번 변경 밖 · 색은 이전 결정 | 사용자 결정 후 |
| 토스트 퇴장 화면 실측 | 앱에 토스트를 쓰는 화면이 아직 없다 | 토스트를 쓰는 화면이 생길 때 |
| 실기기 · 저사양 프레임 | 헤드리스 Chrome 만 | `QA-001` |
| RN 모션 | 같은 토큰을 `reanimated` 로 | `RN-REQ` |

## 2026-10-29 REQ 전수 조사

- 머리 정정 블록: FR-34 밑줄 이동은 `layoutId` 가 아니라 `packages/ui/src/Motion/useSlidingIndicator`(`layoutId` 0건)
## 2026-10-30 — 앱 화면 실측 · P-40 결함 수정 (사용자 "확인할 수 있는것들은 전부 확인")

확인용 초대 코드 5개(`invite_codes` note "확인용")로 새 계정을 만들어 실스택(서버 4000 → BFF 4001 → 웹 3100)으로 확인했다. 온보딩은 390 앱 웹뷰(UA `SALTApp/`).

| P | 결과 |
|---|---|
| P-3 초대 수락 | 수락 뒤 다음 단계 위에 "초대를 수락했어요" + 체크 |
| P-35 진행 표시 | 점 `●초대 코드 ○첫 거래 ○첫 목표` → `○초대 코드 ✓ ●첫 거래 기록 ○첫 목표` → 목표 뒤 `● 첫 목표` |
| P-40 단계 밀림 | **결함 → 고침(`16bd446`)** — 매 프레임 기록: 수락 직후 로딩 화면이 1프레임 단계 영역을 내려 `initial={false}` 로 다시 그려져 밀림이 한 번도 없었다(초대 ×12 → 로딩 ×1 → 다음 단계 정지 ×228). 고친 뒤 초대 퇴장 15프레임 → 다음 단계 진입 24프레임 → 정지 |
| P-4 온보딩 끝 | 거래 · 목표 뒤 "준비가 모두 끝났어요" · 성공 그래픽 · [홈으로] |
| P-5 위험 기준 저장 | 리포트 `PUT {monthlyLossBudget:{amount:100000,unit:krw}}` → "기준을 저장했어요" + 체크 그래픽 |
| P-5 결과 태그 저장 | 임시 계정 BTC 매수 · 매도 → `EvaluateTradeDecisions` 로 결과 1행 → [태그 고치기] → 체크 → 확정 `PUT {tags:[…]}` → "확정했어요. 미러를 다시 셌어요" + 체크 그래픽 · `aria-live=polite` |
| P-36 숫자 굴리기 | 첫 렌더는 값 그대로(설계). 홈을 연 채 평가금이 바뀌고 30초 뒤 다시 보이면 153,000 → 176,000 사이 중간값 16개 → 정확히 176,000. 줄인 모션은 176,000 → 199,000 바로 |

확인 뒤 임시 계정 5 · 초대 코드 5 삭제 — users 5 → 5 · invites 6 → 6 · `user_id` 열 전 테이블 남은 행 0. 평가금은 임시 계정 보유 행에만 넣었다(로컬 BFF 시세 워커가 꺼져 있어 0 이었다).

관찰(범위 밖): 홈 보유 섹션 제목이 "주식"인데 코인 보유도 그 아래에 있다(`PORTFOLIO_MESSAGES.stockHeading`, 기존).

검증: `pnpm check-types` · `pnpm lint` · `pnpm test`(core 51 · ui 43) · `test:layer-check` · `web` · `web-tax` build(`/onboarding` 152 kB).

## 2026-10-30 — F000 종목 검색 · 추적 자산 상한 (파일만 걸침)

- 파일만 걸침 — 관심 종목 빈 상태 `EmptyState` 에 검색 링크 `action`(그래픽 무변경). 검색 화면 상태는 `StatusLine`(그래픽 포함) · 스켈레톤
- 확인: 실화면 실패 · 0건 상태

미검증: 없음 — 판단 무변경

## 2026-11-02 — 파일만 걸침 (F008 해설 근거)

- `explain-symbol/model/messages.ts`(이 REQ 가 머리 주석 주인)에 칩 링크 스크린리더 문구 `citationLinkLabel` 추가 — 그래픽 · 모션 무변경. `pnpm check-types` · `lint` · `web build` 통과

미검증: 없음(화면 확인은 `FE-REQ-038` 표).

## 2026-11-02 — zone = 도메인 F0 (`FE-REQ-052`)

- 변경: 파일만 걸침 — 같은 eslintrc · `layer-rules.cjs` 의 다른 줄만. `motion/react` 금지 · `not-found` 무변경
- 검증: `pnpm lint` · `check-types` · `test`(core 62 · ui 43) · `test:layer-check`(차단 12 · 통과 7) · `build` 5/5 · 실기동 rewrites — `checklists/FE-REQ-052.md` §2
- 미검증 · 범위 밖: 없음

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 9개(경로 이동 내용 무변경 3 · 수정 4 · 추가 1 · 삭제 1). 계약 · 동작 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 앱 내비게이션

- 공용 레이아웃 문구 파일에 `NAVIGATION_FRAME_MESSAGES`(내비 이름) 한 줄(`e0bce695`). 404 문구 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행 · Storybook · 실화면(5화면 × 5폭 · 앱 웹뷰 · WebKit) — `salt-microFe/requirements/reports/checklists/FE-REQ-054.md` §2

## 2026-11-03 — MONEY-S1b P-24 저축 목표 진척 장면

- `@repo/ui/progressScene` `ProgressScene`(`84871e70`) — 종류 5 · 칸 = 서버 값 · 이동은 transform 만(채운 길 scaleX · 그림 x) · `initial={false}`(서버 HTML 은 지금 칸)
- 확인: `@repo/ui` check-types · test 43 · Storybook 빌드(`Components/ProgressScene` 3 이야기) · 실측 기본 설정 10프레임 이동 · 줄인 모션 중간 프레임 0 · `aria-hidden` + 쓰는 쪽 글

## 2026-11-04 — 로고(`FE-REQ-051`) · `25f182f6`

- 파일만 걸침 — 이 REQ 의 동작 · 값 diff 0. 모노레포 check-types · lint · test · zone 5 빌드 · 훅 통과(`checklists/FE-REQ-051.md`)

## 2026-11-05 — 금융 팁 S2a(`MONEY-S2a-tips-content`)

- 몫: 새 패키지 `@repo/domain-tips` `.eslintrc.json` 에 같은 `motion/react` · `motion` 금지 줄(복사). 금융 팁 화면에 움직임 0
- 검증: `pnpm lint` 13/13 · 슬라이스 검증
- 미검증: 없음

## 2026-11-06 — 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`)

- 기존 `Illustration` scene 셋 재배치 · 줄인 모션 규칙 그대로

## 2026-11-09 — Modal `article`

| 항목 | 결과 |
|---|---|
| 움직임 변형 0(크기 · 글자만) · 줄인 모션 그대로 · Storybook `Article` 빌드 | 통과 |

## 2026-11-18 F006 알림 화면 확인 3회차(`feat/f006-alerts-screen`)

- 패널 등장(`enterReveal`) 무변경 · zone 다섯 빌드 통과
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 루트 체크리스트 `requirements/reports/checklists/F006-alerts-screen.md` §7

## 2026-11-19 `FE-REQ-047` 데스크톱 틀이 걸침

- 섹션 탭의 미끄러지는 밑줄(P-31)을 지웠다 — 탭은 글자 진하기로만(`FE-REQ-047` FR-4). 세그먼트의 미끄러지는 알약은 그대로
- 확인은 `FE-REQ-047` 체크리스트 2026-11-19 절(실화면 1440 · 900 · 390 앱 UA · 영역 검증 · zone 다섯 빌드)

## 2026-11-19 — `FE-REQ-049` 상세 재설계 걸침

- `FE-REQ-049` 상세 재설계가 걸침 — `Tabs` 알약 변형이 세그먼트와 같은 미끄러지는 선택 면(`useSlidingIndicator`)을 씀 · 누름 피드백을 `@repo/ui/press` 로 공개(머리 버튼이 씀) · 상세 패널 면(`detailPanel`)에 블록 등장(`enterReveal`)
- 확인: `pnpm check-types` · `lint` · `test` · zone 5 운영 빌드 · 실화면 1920 · 1440 · 1280 · 1024 · 390 앱 UA(임시 소유자 계정) — 본문 `FE-REQ-049` 체크리스트 같은 날 절 · 루트 `requirements/specs/done/F000-detail-redesign-slice.md`
- 미검증: 없음(이 REQ 몫)

## 2026-11-20 `FE-REQ-071` 짝

- 로그인 화면 문구 import 자리만 `@repo/web-shared/layout/sign-in` 으로 — 검증은 `FE-REQ-071` 체크리스트(check-types · lint · test · zone 여섯 운영 빌드)

## 2026-11-21 `FE-REQ-073` 걸침

- [x] `Illustration` 장면 `addToHome`(공유 버튼 → 추가 메뉴 → 더하기) — 휴대폰 설치 안내 시트 — 확인: Storybook 빌드 · 끝 프레임 확인(`checklists/FE-REQ-073.md`)

## 2026-11-26 `FE-REQ-062` 걸침

- [x] `@repo/ui/enterReveal` 에 막대 차오름(`growInX` · `growInY`) · 행 등장(`enterRow`) · 차트 드러남(`chartReveal` — 바깥 `<svg>` `clip-path`) 더함, `enterReveal` 값 그대로. `useRolledNumber` 이징을 `Motion/bezier.ts` 로 나눔(값 같음). 버튼 · 아이콘 버튼 · 목록 행에 누름 0.97(옛 버튼 아래로 1px) — 실화면 1440 15화면 · 390 4화면 · 줄인 모션 — 측정은 `checklists/FE-REQ-062.md`

## 2026-11-26 `FE-REQ-079` 걸침

- [x] `Illustration` `xs`(48px) + 스토리 · 배치표 P-41 — `build-storybook` 통과 · 실화면 1280 · 390 머리 그림 48×38 · `aria-hidden` · opacity 1(측정은 `checklists/FE-REQ-079.md` FR-6)
