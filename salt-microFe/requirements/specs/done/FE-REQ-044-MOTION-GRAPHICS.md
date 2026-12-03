---
id: FE-REQ-044
area: fe
kind: UI
title: "공통 > 그래픽 · 모션 · 마이크로 인터랙션 UI 정의 — 상태 그래픽 · 장면 일러스트 · 누름/숫자/등장"
priority: high
labels: [UI 정의, 공통, design-system, motion, illustration, micro-interaction, a11y]
created: 2026-09-30
revised: 2026-12-03
source: 사용자 결정 2026-09-30 — 참고한 국내 금융 앱들처럼 그래픽 애니메이션 · 마이크로 인터랙션을 "무조건" 넣는다. 온보딩만이 아니라 모든 페이지의 필요한 자리에. 라이브러리는 Framer Motion(`motion`)
---

## Summary

상태가 바뀌는 자리에 그래픽 한 장 + 짧은 움직임을 두는 규칙과 그 배치를 정의한다. 상태 그래픽 · 장면 일러스트 · 마이크로 인터랙션 세 층으로 나눈다.

완료 · 빈 상태 · 오류 · 막힘이 글자만 바뀌지 않고, 무엇이 방금 일어났는지 그래픽 한 장 + 1초 안에 끝나는 움직임으로 먼저 알린다. 문장이 주인공이고 그래픽은 증거다.

| 층 | 무엇 | 예 |
|---|---|---|
| 상태 그래픽 | 상태 하나에 그래픽 하나. 완료 · 진행 · 빈 상태 · 오류 · 막힘 | `거래 기록이 등록됐어요` 체크 · `분석이 완료됐어요` · `아직 기록이 없어요` |
| 장면 일러스트 | 기능의 의미를 보여 주는 한 장면. 화면 머리 · 안내 · 온보딩 | 동전이 주머니에 모인다(적립) · 캔들이 솟는다(분석) · 저울(비중) |
| 마이크로 인터랙션 | 조작에 대한 즉각 반응 | 누름 축소 · 숫자 굴러가기 · 카드 차례 등장 · 선택 표시 이동 |

---

## Layout Explanation

### 그래픽 원칙

| 원칙 | 내용 |
|---|---|
| 색 | 한 가지 색 계열 + 그라데이션 한 겹. 면은 채도 높은 한 색, 위쪽 옅은 하이라이트, 아래 살짝 짙게. 외곽선 없음 · 그림자 한 겹. 색은 파랑 계열(`colors.graphic`, #3A7BFF 중심) — 버튼 · 브랜드 보라와 별개인 그래픽 전용 토큰(사용자 결정 2026-09-30) |
| 배경 · 위치 | 배경은 위에서 아래로 옅어지는 그라데이션, 그래픽은 화면 가운데 · 문장 아래 · 버튼 위 |
| 길이 | 한 장면은 1초 안에 끝난다. 떨어지고 → 닿고 → 한 번 출렁이고 → 멈춘다. 무한 반복은 진행 중(로딩)에만 |
| 의미 | 적립 = 위에서 아래로 떨어져 모인다 · 분석 = 왼쪽부터 차례로 솟는다 · 완료 = 선이 그려지고 튄다 |
| 문장 | 문장이 주인공, 그래픽은 증거. 제목 · 설명 문장은 그래픽 없이도 뜻이 통해야 한다(그래픽은 `aria-hidden`) |

### 기반 값 (FR-1 ~ FR-5)

| 항목 | 내용 |
|---|---|
| 모션 토큰(FR-1) | `@repo/tokens` `motion` — 길이(instant 0.12 · base 0.24 · slow 0.4 · scene 0.9초) · 이징(enter · exit · move) · 스프링(snappy · bouncy · gentle) · stagger 0.04초(8개까지) · 누름 배율 0.97. 웹 CSS 는 `vars.motion.duration.*` · `vars.motion.easing.*` 문자열로 받는다. 숫자를 컴포넌트에 직접 쓰지 않는다 |
| 라이브러리(FR-2) | `framer-motion` v12 — `m` + 루트 `LazyMotion`(기능 묶음 동적 import). `motion` 컴포넌트 · `motion/react` 는 ESLint 로 막는다(트리셰이킹이 안 돼 첫 로드 +45 kB 실측). 웹 전용. RN 은 같은 토큰을 `react-native-reanimated` 로 읽는다(`RN-REQ` 에서) |
| 줄인 모션(FR-3) | 루트에 `MotionConfig reducedMotion="user"`. OS 설정이 줄이기면 이동 · 크기 · 회전은 끄고 투명도만 남긴다. 진행 중 그래픽은 멈추지 않고 느려진다(`performance-frontend.md`) |
| 성능(FR-4) | `transform` · `opacity` 만 움직인다(레이아웃 속성 금지). 첫 화면 밖 그래픽은 보일 때 재생(`whileInView` · `once`). 그래픽은 인라인 SVG 로 그리고 이미지 · Lottie JSON 을 받지 않는다 |
| SSR(FR-5) | 그래픽 컴포넌트는 서버에서 마지막 프레임(정지 상태)으로 그려진다. 하이드레이션 전 빈칸 · 레이아웃 이동 0 |

### 상태 그래픽 `@repo/ui/statusGraphic` (FR-10 ~ FR-13)

| 항목 | 내용 |
|---|---|
| 종류(FR-10) | `StatusGraphic` `kind`: `success`(원이 차오르고 체크가 그려진 뒤 한 번 튄다) · `progress`(점 세 개가 차례로 뛴다, 반복) · `empty`(빈 상자가 살짝 내려앉는다) · `error`(느낌표가 좌우로 한 번 흔들린다) · `blocked`(자물쇠가 닫힌다) |
| 크기 · 색(FR-11) | `sm`(40) · `md`(72) · `lg`(120). 색은 톤 토큰(성공 = 브랜드, 오류 = `status.error`, 빈 상태 = neutral) |
| 자리(FR-12) | `EmptyState` 의 `icon` 자리에 꽂아 쓴다 — 새 결과 화면 컴포넌트를 만들지 않는다 |
| 완료 문구(FR-13) | 사실만. `거래 기록이 등록됐어요` · `분석이 완료됐어요` · `목표를 추가했어요` · `초대를 수락했어요`. 수익 · 매매 결과를 축하하지 않는다(아래 제품 기준) |

### 장면 일러스트 `@repo/ui/illustration` (FR-20 ~ FR-22)

| `scene`(FR-20) | 움직임 · 쓰임 |
|---|---|
| `coinPouch` | 동전이 떨어져 주머니에 들어가고 주머니가 출렁인다 — 적립 · 기록 |
| `candles` | 캔들 다섯 개가 왼쪽부터 솟고 표식이 내려앉는다 — 분석 · 시세 |
| `scale` | 저울이 흔들리다 수평을 찾는다 — 목표 비중 |
| `coachBubble` | 말풍선이 부풀고 점이 뛴다 — 코치 |
| `target` | 과녁에 화살이 꽂힌다 — 목표 |
| `ledger` | 장부가 펼쳐지고 줄이 차례로 채워진다 — 거래 기록 |

- 한 번 재생 후 마지막 프레임에 멈춘다. `loop` 는 진행 중에만(FR-21).
- 비즈니스 문구를 갖지 않는다(`packages/ui` 원칙). 문장은 쓰는 쪽이 둔다(FR-22).

### 마이크로 인터랙션 (FR-30 ~ FR-36)

| 항목 | 내용 |
|---|---|
| 누름(FR-30) | `Button` · `IconButton` · `Chip` · 링크 카드: 누르는 동안 0.97 축소, 떼면 snappy 스프링 복귀. 비활성은 반응 없음 |
| 숫자 굴러가기(FR-31) | `NumberText` `animate` — 값이 바뀌면 이전 값에서 새 값으로 base 길이만큼 굴러간다. 표 안 시세처럼 1초에 여러 번 바뀌는 곳은 쓰지 않는다 |
| 카드 차례 등장(FR-33) | 페이지 첫 진입에서 카드가 8px 아래에서 올라오며 나타난다, 0.04초 간격 8개까지. 스트리밍 SSR 로 늦게 도착한 블록도 같은 등장 |
| 선택 표시 이동(FR-34) | 선택 표시가 새 탭으로 미끄러진다 — `Tabs` 알약 · `SegmentedControl`. 섹션 탭은 글자 진하기로만 구분하고 밑줄을 두지 않는다 |
| 바텀시트 · 모달 · 토스트(FR-35) | 들어올 때 enter, 나갈 때 exit 이징. 나가는 애니메이션이 끝난 뒤 DOM 에서 뺀다(`AnimatePresence`) — 시트 · 모달(다이얼로그) · 토스트 |
| 단계 전환(FR-36) | 온보딩 단계가 넘어가면 옆으로 밀려난다(앞 = 왼쪽, 뒤 = 오른쪽). 거래 입력은 한 화면이라 단계가 없다 |

- 시세 가격에는 깜빡임을 넣지 않는다(FR-32) — 기존 등락률 칸 깜빡임만 남는다.

### 배치 (FR-40)

배치표의 자리에 넣는다. 표에 없는 자리에 그래픽을 더할 때는 이 표에 먼저 행을 추가한다. 단계(A · B · C · S1b)는 이 REQ 안의 구현 순서다.

#### 상태 그래픽 — 완료

| # | 자리 | 넣은 것 | 단계 |
|---|---|---|---|
| P-1 | 거래 기록 저장(`features/record-transaction` `RecordTradeCard`) | 패널 위 `StatusToast` `거래 기록이 등록됐어요` 가 잠깐 떴다 사라지고, 버튼 아래 `success` sm 줄은 남는다. 계획 저장 실패는 `error` sm | A |
| P-2 | 목표 추가(`features/add-goal`) | 제출 → `success` lg `목표를 추가했어요` 한 장면 뒤 홈. 제출 중 버튼 `loading` | A |
| P-3 | 초대 수락(`features/accept-invite` · 온보딩) | `success` md `초대를 수락했어요` 후 다음 단계로 민다(FR-36) | A |
| P-4 | 온보딩 끝(`widgets/onboarding-flow`) | `success` lg `준비가 끝났어요` | A |
| P-5 | 위험 기준 저장 · 결과 태그 저장(`set-risk-budget` · `confirm-outcome-tags`) | `success` sm 인라인 | B |
| P-6 | 코치 분석 완료(`features/explain-symbol` 스트림 끝) | 패널 위에 잠깐 떴다 사라지는 `분석이 완료됐어요`(`StatusToast`) — 헤더에 남기지 않는다 | B |

#### 상태 그래픽 — 빈 상태 · 오류 · 막힘 · 진행

| # | 자리 | 넣은 것 | 단계 |
|---|---|---|---|
| P-10 | 목표 목록(`entities/goal` `GoalList`) | `EmptyState` + `Illustration target` `아직 목표가 없어요` + `목표 추가` · 로딩 스켈레톤 · 오류 `error` | A |
| P-11 | 보유 자산 없음(`entities/portfolio` `HoldingSummaryList` · `InvestmentSummary`) | `EmptyState` + `empty` · 로그인 필요는 `blocked` | A |
| P-12 | 관심 종목 없음(`widgets/market-board` `WatchlistTab`) | `icon={<StatusGraphic kind="empty" />}` | A |
| P-13 | 코치 리포트 없음 · 추천 없음(`widgets/coach-console` `CoachReport`) | `EmptyState` + `Illustration coachBubble` | A |
| P-14 | 블록 오류(`shared/ui` `SectionBoundary`) | `StatusGraphic error` sm + 토큰 색 · 문장 유지 | A |
| P-15 | 404(`app/not-found.tsx` — 잘못된 종목 코드) | `not-found` — `Illustration candles` 흐린 판 + `찾는 종목이 없어요` + `투자 화면으로` | A |
| P-16 | 판정 막힘(`entities/coach` `BlockedNotice`) | 자물쇠를 달지 않는다 — 오류처럼 보이면 안 되는 정상 상태 · 정보 아이콘(`BlockedNotice` 주석). 반복 금지 | 유지 |
| P-17 | 코치 카드 `불러올 수 없어요` 한 줄들(`ZoneSummary` · `JudgmentSummary` · 코치 패널 · 예측 · 사건 · 쏠림) | `error` sm 인라인 + 문장 | C |
| P-18 | 코치 카드 빈 상태(보유 없음 · 표본 적음 · 주의할 점 없음) | `empty` sm 인라인. `주의할 점 없음` 은 성공 톤 아님(판정 축하 금지). 투자 화면 요약 띠(`judgment-overview`)의 한 줄 칸은 제외 — 한 줄 높이 띠라 그래픽이 들어가면 띠가 깨진다 | C |
| P-19 | 표 로딩(`RealtimeMarketTable` · `WatchlistTab`) | 행 스켈레톤 | C |

#### 장면 일러스트

| # | 자리 | 장면 | 단계 |
|---|---|---|---|
| P-20 | 온보딩 단계별 머리 | 초대 = `coachBubble` · 고르기 = `coinPouch`(본문은 폼이라 장면 숨김) · 첫 기록 = `ledger` | A |
| P-21 | 로그인(`pages/login`) 브랜드 아래 | `coinPouch` | A |
| P-22 | 홈 온보딩 카드(`OnboardingCard`) | 다음 단계 장면 sm | B |
| P-23 | 목표 추가 머리(`pages/add-goal`) | `target` | B |
| P-24 | 저축 목표 진척 — 목록 카드 sm · 상세 머리 md(`entities/goal` `GoalScene`, `FE-REQ-056` FR-8) | `@repo/ui` `ProgressScene` — 템플릿별 그림(여행 비행기 · 첫 차 · 비상금 우산 · 주거 집 · 나머지 병)이 10칸 길을 한 칸씩. 칸은 서버 `scene.step`, 적립으로 칸이 바뀔 때만 한 칸 움직이고 멈춘다. 진척은 `10칸 중 N칸` 글로도 | S1b |
| P-41 | 한 장 패널 AI 해설 상자(`entities/coach` `ExplainBox`, `FE-REQ-079` FR-6) | 머리 `Illustration coachBubble` `xs`(48) · 문장은 보일 때 차례 등장(`whileInView` once · 30%) · 날을 바꾸면 다시 | 2026-11-26 |

#### 마이크로 인터랙션

| # | 자리 | 넣은 것 | 단계 |
|---|---|---|---|
| P-30 | `@repo/ui` `Chip` · `TextButton` · `Toggle` · `Keypad` · `Tabs` · `FilterTabs` | 누름 축소(FR-30) | B |
| P-31 | `Tabs` · `SegmentedControl` | 선택 표시 미끄러짐(FR-34) | B |
| P-32 | `BottomSheet` · `Dialog` | 등장 · 퇴장(FR-35) | B |
| P-33 | `StarIcon` 관심 종목 토글 | 별이 한 번 튄다(spring bouncy) | B |
| P-34 | `Checkbox` | 체크 선이 그려진다 | B |
| P-35 | `ProgressStepper`(온보딩) | 진행 막대가 차오른다 | A |
| P-36 | `NumberText` → 홈 보유 합계(`InvestmentSummary`) | 숫자 굴러가기(FR-31). 목표 모은 돈(`GoalSavedSection`)은 서버가 포맷한 문자열이라 굴리지 않는다 | B |
| P-38 | 실시간 기준 시각 점(`RealtimeAsOf`) | 연결 중 숨 쉬는 점 | B |
| P-39 | 페이지 카드(홈 · 투자 · 상세 · 리포트) | 차례 등장(FR-33) | C |
| P-40 | 온보딩 단계 본문 | 옆으로 밀림(FR-36) | A |

- 이미 있는 애니메이션(설명 스트림 · 예측 팬차트 · 사건 카드 · 가격 틱 · 등락률 깜빡임 · 스켈레톤 · 스피너 · 토스트 · 모달)은 다시 만들지 않는다. 길이는 토큰과 값이 같은 것만 토큰으로 옮겼다(900ms → scene · 400ms → slow · 240ms → base, 5곳). 나머지는 컴포넌트별 안무라 이전 결정대로 둔다.

### 제품 기준 (타협 대상 아님)

- 수익 · 매매 결과를 축하하지 않는다. 성공 그래픽은 기록 · 분석 · 설정이 끝났다는 사실에만. 손익 숫자에 폭죽 · 반짝임 금지 — "잘 샀다"는 신호가 되면 확신 표현(마스터 인덱스 §6-4)과 같다.
- 상승 · 하락 깜빡임은 방향 사실만. 추천 · 판정 카드에 끌어당기는 반복 모션(맥박 · 흔들림)을 두지 않는다.
- 주문 버튼이 없으므로 `매수 완료` 류 그래픽은 존재하지 않는다.

### 하지 않는 것

- Lottie · 동영상 · 외부 그래픽 파일 — 번들 · 요청이 늘고 색 토큰을 못 따른다. 인라인 SVG 만.
- 스크롤에 묶인 패럴랙스 — 메인 스레드 비용(`performance.md`).
- RN 앱 모션 — 같은 토큰으로 `RN-REQ` 에서.
- 사운드 · 햅틱.
- 시세 가격 · 시장 요약 카드 가격 변동 깜빡임(FR-32 · P-37).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 정정(전수 조사 2026-10-29): FR-34 밑줄 이동은 `layoutId` 가 아니라 `packages/ui/src/Motion/useSlidingIndicator`(`layoutId` 0건).
  - 결정: FR-32 시세 변동 깜빡임(가격 셀이 오르면 상승색 · 내리면 하락색 배경이 0.4초 옅어진다)과 P-37(시세 표 가격 `PriceCell` · 시장 요약 카드 `MarketSummaryCard`)은 안 한다 — 사용자 결정 2026-09-30("가격에는 안 해도 될 듯"). 등락률 셀 · 상세 가격의 기존 깜빡임만 남는다.
  - 구현: FR-32 방향은 색 + 글자(`aria-live` 없음 — 스크린리더를 시끄럽게 하지 않는다). P-24 `ProgressScene` 은 `initial={false}`(서버 HTML 은 지금 칸).
  - 구현: FR-33 `@repo/ui/enterReveal`(CSS) · `Card` · 앱 `panel` 표면. FR-36 부분 — 온보딩 완료. FR-40 완료 — A · B · C (P-16 · 18 일부는 설계 결정으로 유지). 상태 표의 FR 상태는 모두 완료.
  - 구현: 배치표의 이전 상태 — P-1 회색 문장 `기록했어요`, P-2 · P-3 없음, P-10 빈 카드 · `Loading...` · `Error loading goals`(영문), P-14 인라인 스타일 회색 상자(하드코딩 색), P-15 Next 기본 404. P-1 ~ 6 은 아무것도 안 보이는 곳이 넷이었다.
  - 배경: 지금 화면은 상태가 바뀌어도 글자만 바뀌었다. 참고한 국내 금융 앱들은 같은 순간을 그래픽 한 장 + 짧은 움직임으로 먼저 알린다.
- **2026-11-26**: 걸침 — `FE-REQ-079` FR-6(`feat/ai-commentary-history`): `Illustration` 크기 `xs`(48px) + 스토리 · 배치표 P-41(해설 상자 머리 그림 · 문장 보일 때 재생). 장면 · 다른 크기 값 그대로
- **2026-11-26**: 걸침 — `FE-REQ-062`(`feat/fe-req-062-interaction-motion`): `@repo/ui/enterReveal` 에 막대 차오름(`growInX` · `growInY`) · 행 등장(`enterRow`) · 차트 드러남(`chartReveal` — 바깥 `<svg>` `clip-path`) 더함, `enterReveal` 값 그대로. `useRolledNumber` 이징을 `Motion/bezier.ts` 로 나눔(값 같음). 버튼 · 아이콘 버튼 · 목록 행에 누름 0.97(옛 버튼 아래로 1px)
- **2026-11-21**: 걸침 — `FE-REQ-073`(`feat/fe-req-073-mobile-offline-install`): `Illustration` 장면 `addToHome`(공유 버튼 → 추가 메뉴 → 더하기) — 휴대폰 설치 안내 시트
- **2026-11-20**: `FE-REQ-071` 짝(휴대폰 PWA zone) — 로그인 화면 문구 import 자리만 `@repo/web-shared/layout/sign-in` 으로
- **2026-11-19**: `FE-REQ-049` 상세 재설계가 걸침 — `Tabs` 알약 변형이 세그먼트와 같은 미끄러지는 선택 면(`useSlidingIndicator`)을 씀 · 누름 피드백을 `@repo/ui/press` 로 공개(머리 버튼이 씀) · 상세 패널 면(`detailPanel`)에 블록 등장(`enterReveal`)
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — 섹션 탭의 미끄러지는 밑줄(P-31)을 지웠다 — 탭은 글자 진하기로만(`FE-REQ-047` FR-4). 세그먼트의 미끄러지는 알약은 그대로
- **2026-11-18**: F006 알림 화면 확인 3회차(`feat/f006-alerts-screen`) — 파일만 걸침 — `surface.css.ts` `panelDescription` 글자색만 2단으로(FR-13 · 대비). 패널 등장 움직임 · 모양 무변경. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-09**: `@repo/ui` Modal 에 `size="article"` 변형(읽는 모달 — `FE-REQ-065`) · 등장 · 퇴장 움직임은 그대로
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): 온보딩 장면 배치(P-20) — 초대 = 대화 · 고르기 = 동전 주머니(본문은 폼이라 장면 숨김) · 첫 기록 = 장부. 새 장면 0 `c1baa77a`
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`) — 이 REQ 에 걸린 몫: 새 패키지 `@repo/domain-tips` `.eslintrc.json` 에 같은 `motion/react` · `motion` 금지 줄(복사). 금융 팁 화면에 움직임 0
- **2026-11-04**: 로고(`FE-REQ-051`) — 같은 토큰 파일만 걸침(`25f182f6`). 로고는 움직임 0(`motion.md` — 반복 모션은 진행 중에만). 모션 토큰 diff 0
- **2026-11-04**: 화면 전반 움직임(호버 · 눌림 · 등장 · 스켈레톤 · 막대 `scaleX` · 차트 선 그리기)은 `FE-REQ-062`(to-do) — 측정: 가계부 전환 1/25 · 저축 진척 막대 `width` 애니메이션 · 투자 `transition: all` 230곳
- **2026-11-03**: MONEY-S1b — 배치표 P-24(저축 목표 진척 장면) 추가 · `@repo/ui/progressScene` `ProgressScene` 새 컴포넌트 + Storybook(`84871e70`). 진척 칸이 서버 값이라 `Illustration` 의 한 번 재생 장면과 따로 둔다(`motion.md` §1 "새 장면은 scene 추가" 의 예외 — 상태가 칸으로 바뀌는 그래픽). 이동은 transform 만(채운 길 scaleX · 그림 x)
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 공용 레이아웃 문구 파일에 `NAVIGATION_FRAME_MESSAGES`(내비 이름) 한 줄(`e0bce695`). 404 문구 무변경
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 9개(경로 이동 내용 무변경 3 · 수정 4 · 추가 1 · 삭제 1). 계약 · 동작 무변경
- **2026-11-02**: 파일만 걸침 — `apps/web/.eslintrc.json` · `layer-rules.cjs`(이 REQ 가 `not-found` 페이지 레지스트리 줄 주인)의 다른 줄이 바뀜(`FE-REQ-052`). `motion/react` 금지 · `not-found` 줄 무변경. 루트 `requirements/specs/done/MONEY-F0-domain-zones-slice.md`
- **2026-11-02**: 파일만 걸침 — `explain-symbol/model/messages.ts`(이 REQ 가 머리 주석 주인)에 칩 링크 스크린리더 문구 `citationLinkLabel` 추가 — 그래픽 · 모션 무변경. 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-10-30**: 파일만 걸침 — 관심 종목 빈 상태 `EmptyState` 에 검색 링크 `action`(그래픽 무변경). 검색 화면 상태는 `StatusLine`(그래픽 포함) · 스켈레톤 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-30**: 앱 화면 실측으로 P-3 · 4 · 5 · 35 · 36 · 40 · 줄인 모션 숫자 닫음. **P-40 결함 수정** — 초대 수락 직후 로딩 화면이 단계 영역을 내려 밀림이 재생되지 않았다(`16bd446`, 주인 `FE-REQ-010`). 남은 것: 기존 대비 3건(사용자 결정) · 토스트 화면 없음 · 실기기(`QA-001`) · RN — done 이동
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-30**: A 단계 구현. 라이브러리를 `motion/react` → `framer-motion`(`m` + 동적 `LazyMotion`)으로 — 네임스페이스 재수출 때문에 모든 페이지 첫 로드 JS 가 +45 kB 였다(→ +19~25 kB). `EmptyState` `iconFrame` · `StatusLine` 추가 · 그래픽 색 토큰 `colors.graphic` · 이징 `fall` 추가
- **2026-09-30**: 그래픽 색 파랑 계열 확정(사용자 결정) — `colors.graphic` 유지
- **2026-09-30**: B 단계 구현 — 누름(`scale` 독립 속성) · 탭 밑줄 · 세그먼트 알약 미끄러짐 · 시트 · 모달(다이얼로그) 퇴장 · 별 · 체크 튀기(바뀐 순간만) · 보유 합계 굴리기 · 시세 가격 깜빡임(`TickFlash`) · 실시간 점 숨쉬기 · 저장 결과 · "분석이 완료됐어요". P-16 은 설계 결정으로 유지
- **2026-09-30**: C 단계 — 코치 · 시장 카드의 "불러올 수 없어요"(error) · 빈 상태(empty) 한 줄 22곳 → `StatusLine` · 시세 표 로딩 스켈레톤 · 블록 차례 등장(`enterReveal`) · 토스트 퇴장 · 값이 같은 길이만 토큰화. 기존 axe 위반 수정(사용자 승인): 단계 · 입력 라벨 대비 · 안내 문구 `subtle` · 뒤로 버튼 이름 · 로그아웃 상태 프로필 버튼 이름
- **2026-09-30**: Chrome QA 뒤 사용자 결정 — 시세 가격 깜빡임(FR-32 · P-37) 뺐다. `@repo/ui/tickFlash` 삭제
- **2026-09-30**: Chrome QA 뒤 사용자 결정 — 완료 알림은 패널 위에 잠깐 떴다 사라진다(`@repo/ui/statusToast`, 해설 · 거래 기록). 거래 기록은 버튼 아래 줄도 남긴다
- **2026-09-30**: 온보딩 문구 — 계좌 연동은 제품에 없다(전부 수동 입력). 2단계 "계좌 연결 · 업비트 CSV" → "첫 거래 기록"(버튼: 거래 기록하러 가기), 3단계 "월 적립액 · 준비 중" → "첫 목표"(버튼: 목표 정하러 가기), 1단계 제목은 투자 · 저축 둘 다("투자도 저축도 / SALT 한곳에서"). 저축 쪽 장면은 `coinPouch` · `target`
- **2026-09-30**: 초판 — 기반 FR-1~5 · 상태 그래픽 FR-10~13 · 장면 일러스트 FR-20~22 · 마이크로 인터랙션 FR-30~36 · 배치 FR-40
