# FE-REQ-037 (F006 MARKET SUMMARY) — 검증 체크리스트

- REQ: `salt-microFe/requirements/specs/done/FE-REQ-037-market-summary-layout-ui.md`
- 브랜치: `feat/fe-market-summary-strip` (base `main` `c61b9f9`) · 검증일: 2026-09-22
- 상태: **구현 완료 · in-progress 유지** — 머지 후 done
- 환경: 로컬 서버 4000 · BFF 4001/4002 · web dev 3000(로그아웃 상태). 번들은 **프로덕션 빌드**(git worktree 두 개)

## 1. 요구사항

| FR | 판정 | 위치 · 근거 |
|---|---|---|
| FR-1 자리 · 두 탭 | pass | `widgets/market-board/ui/MarketBoard.tsx` — 제목과 `Tabs` 사이, 탭 바깥 |
| FR-2 조회 한 번 · 프론트 상수 0 | pass | `entities/market/api/useMarketQueries.ts` `useMarketSummary`. 종목 목록 · 임계 상수 파일(`summarySymbols.ts` · `model/summary.ts` · `lib/summaryTag.ts`)을 지웠다(`grep -rn "BTC\", \"ETH" apps/web/src` 0건) |
| FR-3 대표 · 작은 항목 · 로고 · `aria-label` | pass | `entities/market/ui/MarketSummaryCard/*`. 1440px 실측: 대표 BTC `115,008,000 -2,115,000 (1.81%)` + 영역 차트, 항목 6(ETH · XRP · SOL · DOGE · ADA · TRX) 3줄 × 2열 |
| FR-4 태그 · 옅은 칠 | pass (부분) | 코드 → 문구 매핑 `MARKET_SUMMARY_MESSAGES.tags`. 오늘 ±5% 종목이 없어 **실화면에 태그가 뜬 모습은 못 봤다** — 서버 단위 테스트(`wide_move`)와 코드만 |
| FR-5 실시간 · 1분 재조회 | pass | `entities/market/lib/useMarketSummaryRealtime.ts`. WS 실측 `{"symbol":"BTC","change24hAmount":-2125000,…}` — BFF 가 거래소 금액을 싣는다 |
| FR-6 링크 | pass | `ROUTES.investmentDetail` (코치 패널과 한 곳) |
| FR-7 배치 | pass | 1440 · 390 스크린샷. 대표 칸이 5:6 비율일 때 차트가 600px 로 커져 "여전히 크다" — 240px · 차트 77 고정으로. 항목 열 260 고정. 390 에서 항목 폭 240 은 변동률이 잘려 280, 대표 칸 높이는 내용(141)에 맞췄다 |
| FR-8 상태 | pass | 스켈레톤 = 띠 높이 176(모바일 240) · 청크 전 자리도 같은 높이. 실패 시 `null` |
| FR-10 대표 아래 줄 · 오늘의 시장 | pass | 1600px 실측: 고가 117,186,000 · 저가 114,454,000 · 거래대금 3,302.7억 / 상승 86 · 보합 19 · 하락 184 + 막대 + BTC 뉴스 3줄. 1280 · 390 에서 상자 숨김 |
| 스켈레톤 폭 | pass | 요약 응답을 멈춘 화면과 실제 화면이 같은 상자(1488×176) · 같은 칸 배치(스크린샷 비교) |
| FR-9 번들 | pass | `/investments` First Load **136 → 136 kB**(페이지 3.42 → 3.55 kB) |
| 금지 문구 | pass | "급등 · 급락" 앱 0건 |

## 2. 게이트

| 게이트 | 결과 |
|---|---|
| `pnpm check-types` · `pnpm lint`(monorepo 6) | pass |
| `pnpm test` | pass — core 11 · ui 43 |
| `build-storybook`(@repo/ui) | pass — `Sparkline` `AreaWithBaseline` 스토리 |
| `web` · `web-tax` 프로덕션 빌드 | pass(worktree) |
| `layer-check` 사후 실행(Bash 로 쓴 17파일) | pass |

## 3. 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 태그 · 옅은 칠이 붙은 실화면 | 오늘 기본 종목 중 ±5% 가 없다 | 변동 큰 날 스모크 또는 `MARKET_SUMMARY_WIDE_MOVE_RATE` 를 낮춰 로컬 확인 |
| 로그인 상태 화면 · 관심 종목 탭에서의 WS 갱신 눈 확인 | 로그아웃 상태로만 봤다(코드상 탭과 무관) | PR 스모크 |
| 등락 금액 첫 값(서버 저장 시세) vs WS 값 차이 | 저장 시세가 오래되면 첫 페인트 금액이 다르다(실측 -2,118,000 → -2,125,000) — WS 첫 틱에 맞춰진다 | `SRV-REQ-036` 범위 밖 항목 |
| 사유 태그 · 지수 · 환율 · 일정 | 서버 소스 없음 | REQ 범위 밖 표 |

## F011 슬라이스 6 — 국내 지수 · 투자자 순매수 (2026-10-26, 파일만 걸침)

| 항목 | 결과 |
|---|---|
| 코인 띠 | 무변경(국내 탭에서만 다른 띠) |
| 같은 규칙 | 국내 띠도 실패 · `unavailable` · 빈 목록이면 안 그림(route 로 확인) · 무엇을 보일지는 서버 |

미검증: 없음

## 2026-10-30 — F000 종목 검색 · 추적 자산 상한 (파일만 걸침)

- 파일만 걸침 — `useMarketQueries.ts` 에 `useAssetSearch` 추가. 시장 요약 훅 무변경
- 확인: check-types

미검증: 없음 — 판단 무변경

## 2026-10-30 — F004 슬라이스 19 차트 1주 탭

- 파일만 걸침 — 웹 `entities/market/model/messages.ts` 에 차트 기간 이름 `1w`. 시장 요약 문구 무변경
- 미검증 · 범위 밖: 없음

## 국내 탭 요약 띠 (F011, 2026-11-02)

- 변경: 칸 · 상자 컴포넌트 선택 prop 과 null 허용, 띠의 자산군 선택
- 검증: `check-types` · `lint` · `test`(core 55 · ui 43) · `test:layer-check` · 훅 사후 실행 exit 0 · `web`(154 · 137 kB) · `web-tax` 빌드 · 실화면 3000 국내 · 코인 탭 — 코인 띠 실화면 무변경
- 미검증 · 범위 밖: 없음

## 요약 띠 좁은 폭 고침 (2026-11-02, `d57f10fb` fix(fe))

- 변경: 1379px 이하 항목 열 `overflowX: auto` · 상자 숨김을 767px 이하로
- 검증: 1024 · 1280 · 1440 · 1600 × 코인 · 국내 탭 가로 넘침 0(전 1024 에서 145px) · 상자 보임 · 국내 일정 3행 · `check-types` · `lint` · 훅 exit 0 · `web` 빌드 154 kB
- 미검증 · 범위 밖: 없음

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`) · 조회 훅 렌더 중 `localStorage` 토큰 읽기 → `useHasAccessToken`(`/search` 수화 불일치 수정)(`b4a59677`). 파일 3개(경로 이동 내용 무변경 0 · 수정 3 · 추가 0 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2


## 2026-11-05 — FE-REQ-013 FR-80 2단계 쿠키 세션

- 파일만 걸침 — `packages/domain-invest/src/entities/market/api/useMarketQueries.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- 확인: check-types · lint · test · zone 4 빌드 · 훅 사후 실행 · 실스택 — `salt-microFe/requirements/reports/checklists/FE-REQ-013.md` 2026-11-05

## 2026-11-06 — F016 단계 A(파일 걸침)

- 변경 · 검증: 요약 띠 위 시장 조치 띠(국내만). 실화면 1280 넘침 0 · axe 새 요소 0
- 미검증 · 범위 밖: 없음
- 루트 슬라이스 `requirements/specs/done/F016-A-market-status-tags-slice.md` · 체크리스트 `requirements/reports/checklists/F016-A-market-status-tags.md`

## 2026-11-10 — F018 걸침

  - `salt-microFe/packages/domain-invest/src/entities/market/api/useMarketQueries.ts` — 시장 조회의 로그인 조건 제거(게스트 토큰으로 이어 봄)

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)

## 2026-11-17 — F017 v4 순서 6 화면 정리(파일만 걸침)

- 심리 · 스마트 머니 조회 훅(`useMarketIntelligencePreview`) 지움(F017 v4 순서 6 · `FE-REQ-064` FR-12)
- 확인: `pnpm check-types` · `lint` · `test` 통과 · 투자 zone 운영 빌드 · 실화면 1440 · 390 · 360(임시 사용자 실로그인) — 본문 `FE-REQ-064` 체크리스트 같은 날 절
- 미검증: 없음(이 REQ 몫)

## 2026-11-20 시세 등락 기준 걸침

- [x] 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0 — 확인은 `salt-microFe` 짝 REQ 체크리스트(`SRV-REQ-061` · `FE-REQ-075`)
