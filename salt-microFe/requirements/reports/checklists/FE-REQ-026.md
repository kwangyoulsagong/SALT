# FE-REQ-026 (F004 UI) — 검증 체크리스트

- REQ: `salt-microFe/requirements/specs/in-progress/FE-REQ-026-coach-preview-panel-ui.md`
- 브랜치: `feat/f004-fe-coach-panel` (base `main` `157c624`) · 검증일: 2026-09-22
- 브랜치: `feat/f004-fe-detail-page` (base `main` `3648186`) · 검증일: 2026-09-22 — §5
- 상태: **부분 완료** — K절(우측 AI 코치 패널) · **L절(상세 분석 페이지 · 해설)**. 주문 전 체크 · 리포트(M) · 추천 카드(A~J 의 카드 본체) 미착수
> **2026-10-29 전수 조사:** 위 "리포트 · 카드 본체 미착수"는 작성 당시 — §6 이 FR-1~5 · 20 · 21 · 30~45 pass(`CoachReport.tsx`). 진입점은 `/coach` 탭 · 홈이 아니라 투자 화면 제목 줄 링크
- **전 영역 통합 기록**: 루트 `requirements/reports/checklists/F004-fe-coach-panel.md` · `F004-fe-detail-page.md`

## 1. 게이트 (A · B)

| FR | 판정 | 위치 · 근거 |
|---|---|---|
| FR-1 카드가 스스로 게이트 | pass | `entities/coach/ui/JudgmentSummary.tsx` — `renderable: false` 면 `BlockedNotice`. 부모는 분기하지 않는다 |
| FR-2 사유별 문구 + "정상 동작" | pass | `COACH_MESSAGES.blocked` 4종 · `blockedNormal` |
| FR-3 표본 수 | pass | `trackSample` (null 이면 줄 없음). 실측 "표본 0건" |
| FR-5 우회 prop 0건 | pass | `grep -r "forceRender\|skipGate" apps/web/src` 0건 |
| FR-10·11 점수 + `scoreNote`, 없으면 점수 없음 | pass (코드) | `judgment.scoreNote &&` — 실데이터는 막힘뿐이라 화면 미확인 |
| FR-13 점수 `aria-label` | pass (코드) | 보이는 "점수 N / 100" 은 `aria-hidden`, 스크린리더용 "100점 중 N점" |
| FR-14 게이지 · 프로그레스바 0건 | pass | 숫자만 |
| FR-4 · FR-6 · FR-7 · FR-12 · FR-20~ | 미착수 | 추천 카드 본체 · 홈 · 리포트 |

## 2. K절 — 우측 AI 코치 패널

| FR | 판정 | 위치 · 근거 |
|---|---|---|
| FR-110 순서 · 기존 컴포넌트 그대로 · PC 2컬럼 유지 | pass | `widgets/coach-panel/ui/CoachPanel.tsx` — `MarketPreview` 에 `coachSlot` · `gaugeFooters`. 실측 1440px 2컬럼 |
| FR-111 SegmentedControl · URL `?mode=` · 없으면 서버 `mode` | pass | `features/switch-coach-mode` · `@repo/ui/segmentedControl` |
| FR-112 재요청 없음 · 히스토리 안 쌓음 | pass · **다르게 구현** | `history.replaceState`(REQ 개정). 실측 요청 0건 |
| FR-113 서버 `label` · 모드 · `validity` · 점수 · 3종 요약 · "매수/매도"·신뢰도 0건 | pass (코드) | `JudgmentSummary` — 막힘뿐이라 화면 미확인 |
| FR-114 판별 union · `BlockedNotice` | pass | 실측 |
| FR-115 `zone.kind` 3분기 · 가격 + 거리 | pass | `ZoneSummary`. `observation` · `unavailable` 실측, `held_rule` 코드만 |
| FR-116 `예측 아님` 상시 · 금지 문구 0 · 거리 % 0 | pass | 거리는 "현재가보다 N원 위/아래". `grep "매수존\|적정가\|목표가\|상승 여력"` messages 0건 |
| FR-117 막혀도 구간 표시 | pass | 실측(막힘 + 관찰 구간) |
| FR-118 게이지 아래 한 줄 · `lowSample` 회색 · 없으면 줄 없음 | pass (코드) | `GaugeTrackRecordLine`. 실측 응답 `[]` → 줄 없음 확인 |
| FR-119 ⑦ 상세 분석 버튼 | pass (슬라이스 6) | `CoachPanel` `footerSlot` — 실측 href `?mode=` 유지 · push · 뒤로가기 |
| FR-120 모바일 폭 접힘 · 375px 가로 스크롤 0 | pass · **다르게 구현** | 접힘 폭은 기존 767px. 375px `scrollWidth = clientWidth` |
| FR-121 `aria-live` 0 · `radiogroup` | pass | roving tabindex · 화살표 · Home/End(`nextIndex.test.ts` 5) |
| FR-160 관심 종목 표 신호 컬럼 0 | pass | 표 무변경 |
| FR-162 신뢰도 % 0 | pass | 타입에 `confidence` 없음 |

## 3. UX 상태

| 상태 | 판정 |
|---|---|
| 로그인 안 됨 | "로그인하면 이 종목의 판단을 볼 수 있습니다." — 요청 안 함 |
| Loading | 판단 · 구간 스켈레톤(최소 높이 128 · 196px), 모드 줄 32px 자리 유지 |
| 판단 조회 실패 | ②③ 자리 "지금 판단을 불러올 수 없습니다." — 차트 · 게이지 · 뉴스 그대로 |
| 모드 계약 깨짐(`null`) | 같은 문구, 구간 없음 |
| 구간 없음 | 사유 한 줄 (실측 `insufficient_price_history`) |

## 4. 미충족 · 미착수 요약

~~L절(FR-130~138)~~ 슬라이스 6(§5). 주문 전 체크(FR-150~156, 서버 선행) · M절(FR-140~144) · A~J 카드 본체 · 홈 게이트 — 다음 슬라이스.

## 5. L절 — 상세 분석 페이지 (슬라이스 6)

| FR | 판정 | 위치 · 근거 |
|---|---|---|
| FR-130 `/investments/[symbol]` · 패널과 같은 뷰모델 | pass · **다르게 구현** | `pages/investment-detail` → `widgets/symbol-analysis`. 조회는 **클라이언트**(토큰이 `localStorage`) · 패널과 같은 쿼리 키. 실측 1회 |
| FR-131 Hero · [관심 추가] · [알림 만들기] 0 | 부분 | 뒤로 · 종목 · 현재가 · 변동률 · 별. **[주문 전 체크] 없음** — 서버 선행(아래) |
| FR-132 오버레이 선 · 범례 `예측 아님` · 기간 6탭 | 부분 | 선은 `zoneToPriceLines`(서버 가격 그대로). **2026-09-22 `FE-REQ-034`**: 상세 차트가 자체 캔버스 차트(`TradingChart`)로 바뀌어 선 가격 배지 · 범위 밖 가장자리 표시가 생겼다. **5탭** — 서버 차트에 `week` 없음. 슬라이스 6 의 1일 탭은 서버 일봉 시각 키(`date`) 때문에 시각이 NaN 이었다 — 같은 REQ 에서 고침 |
| FR-133 선 색 토큰 · 손실 제한만 하락 색 | pass | `special.down` · `neutral.500`. 상승 색 사용 0 |
| FR-134 코치 카드 = 모드 스위치 + 판단 + 근거 · 위험 + 3종 · 같은 게이트 | pass | `JudgmentDetail` — 막힘은 `JudgmentSummary` 가 그린다. 실측(막힘) · 가로채기(열림) |
| FR-135 해설 = 버튼만 · 이유 · 근거 · 주의점 · 뉴스 5줄 · 면책 · 같은 카드 안 3종 · 예상 수익 0 · 막히면 버튼 없음 | pass | `features/explain-symbol` `ExplainCard`. 가로채기 성공 · 429 · 500 · 막힘 실측. 2026-09-22 서버가 `renderable:false` 를 줄 수 있게 돼 합 타입으로 받고 안내 한 줄을 그린다(화면 실측 안 함 — 로컬에서 버튼이 안 뜬다) |
| FR-136 해설이 별도 기간을 그리지 않음 | pass | 응답 `timeframe`("약 25분 이내") 미표시 |
| FR-137 수익 플랜 3단계 · 비중 · 상태 · 현재가와의 차이 / 미보유 문구 | 부분 | `ProfitPlan` — 실데이터 `held_rule`. **"거래 기록 추가" 진입 없음**(F006) |
| FR-138 모드 전환이 선 · 구간 표 · 코치 카드를 함께 · 해설 초기화 | pass | 같은 `modeView` 에서 셋 다 · 해설은 `key={mode}` (진행 중 요청 `ERR_ABORTED`) |
| FR-102 익절 3단계 `<table>` | pass | `<table>` + `<caption>` + `th scope` |
| FR-150~156 주문 전 체크 | **미착수 — 막힘 풀림**(2026-09-22) | 서버가 `stopLossRate` 를 받고 `maxLossOfTotalRate` 를 준다(`SRV-REQ-025` §6). 화면 작업만 남았다 |

## 화면 마감 (2026-09-23, `feat/fe-token-refresh`)

세션을 고쳐 화면이 실제로 뜨자 디자인이 드러났다. 사용자가 참고 화면을 주고 **"배열은 맞는데
디자인이 구리다"** 고 했고, 스크린샷을 받아 세 번 반복해 맞췄다.

| 확인 | 결과 |
|---|---|
| 헤더(FR-131) | 이름 t5 위 · **가격 t1 아래** — 전에는 `Heading level=2` 옆에 가격이 붙어 같은 크기로 경쟁했다 |
| 요약 지표 | 24시간 범위(막대 위 현재가 점) · 거래대금 · 심리 온도 · 시세 기준. **전에는 0개** |
| 헤더 카드 | 배경 위에 떠 있던 헤더를 카드로 묶어 아래 패널과 같은 언어로 |
| 패널 카드 | 제목 줄 추가 · 테두리 → 흰 면 + 그림자. 그림자는 화면에서 새로 정의(토큰 `elevation.sm` 은 흰 배경 전제라 회색 배경 위에서 안 보였다) |
| 표 | 값 오른쪽 정렬 · `tabular` · t6 bold, 보조 문구 t8 tertiary, 행 구분선 `neutral[100]`(마지막 행 없음) |
| 성적 3칸 | 숫자 t5 bold · 라벨 t8 — 두 단계 차이 |
| 사례 목록 | 날짜 ↔ 결과 · 수익률 양끝 정렬 + 행 구분선 |
| [해설 보기] | 외곽선 알약 → **채운 버튼 · 전체 폭**. 카드의 유일한 행동이다 |
| 사용자 확인 | **"너무 좋다"** (2026-09-23) |

### 판단

- **섹션 탭을 따르지 않았다.** 참고 화면은 패널이 열 개 가까워 탭으로 나눈다. 우리는 넷이고,
  탭을 두면 판단과 근거 3종이 다른 탭으로 갈라진다(공통 수용 기준 1)
- 면책을 카드 안에서 **하단 고정 띠**로 올렸다 — 스크롤 위치와 무관하게 보여야 하는 계약이다

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 참고 화면과의 치수 비교 | Chrome 확장 미연결 — 스크린샷으로만 맞췄다 | 확장 연결 시 |
| 상세 맨 위 프로필 블록 | 종목 상세에 사용자 프로필이 올라와 있는 것이 어색하다. 제품 결정이라 임의로 지우지 않았다 | 사용자 확인 |

## 6. M절 — 코치 리포트 `/coach/report` (슬라이스 15, 2026-09-23, `feat/fe-f004-coach-report`)

루트: `requirements/reports/checklists/F004-fe-coach-report.md`

| FR | 판정 | 위치 · 근거 |
|---|---|---|
| FR-1~3 | **pass** | `entities/coach/ui/RecommendationCard.tsx` — 막힘은 카드 자신이 `BlockedNotice`(사유 · 표본 · "정상 동작") |
| FR-4 | **pass(코드)** | 근거 · 과거 성적 · 틀렸던 때를 접지 않고 차례로. `renderable:true` 렌더는 실데이터 없음 |
| FR-5 | **pass** | `forceRender` · `skipGate` grep 0 |
| FR-7 · FR-103 | **pass(코드)** | `topFactors` 만 `<details>` |
| FR-10~14 | **pass(코드)** | 숫자만 · `scoreNote` 같은 줄 · `aria-label` 대체 텍스트 · 게이지 0 |
| FR-12 · FR-100 | **pass(코드)** | 배지 색 + "매수 검토" 등 글자 + 모양(▲▼■◆, `aria-hidden`) |
| FR-20 · 21 | **pass(코드)** | 적중률 · 평균 · 최대 낙폭 + `최근 N회` · `표본 부족` 회색 |
| FR-22 · 23 | **미착수** | 성적표 BFF 없음 |
| FR-30~33 | **pass(코드)** | 실패사례 날짜 · 사건 · 결과 전부 · 접지 않음 |
| FR-40~45 | **pass(코드)** | `ExitPlanList` — 손실 제한 · 1차 익절 검토(가격 + 현재가와의 차이 금액) · 추세 유지 조건 문장 · `<table>` · `예측 아님` · 보유 0건 문구 |
| FR-60 · 61 | **pass(코드)** | `describeBehaviorFact` — `factCode` 3종 → 수치 문장, 모르는 코드 줄 없음 |
| FR-63 | **다르게** | 계약에 거래 수가 없어 가를 수 없다 — 빈 목록은 "기록된 반복 패턴이 없습니다" |
| FR-70~72 | **미착수** | 피드백 BFF · 화면 |
| FR-73 | **다르게** | `staleHours > 24` 임계 없음 — 경과 시간은 늘 표시(0 제외), 버튼은 늘 있고 쿨다운이 막는다. 임계는 서버가 줄 것(PM) |
| FR-74 · 76 | **pass(코드)** | `features/regenerate-coach` — 비활성 + "N분 N초 뒤", 429 도 같은 모양 · 오류 없음 |
| FR-75 | **pass(코드)** | `Button loading` · 색을 빼지 않음 |
| FR-80~82 | **미착수** | 성향 설정 |
| FR-90 | **pass** | 하단 고정 면책 · BFF 가 면책 없으면 `unavailable` |
| FR-91 | **pass(코드)** | `kr_stock:no_realtime_data` → 문장, 모르는 코드 줄 없음 |
| FR-92 · 93 | **pass(코드)** | `source: rule` → `규칙 기반 설명` · `llm` → `Badge tone="ai"` + 생성 시각(헤더) |
| FR-140 | **부분** | `/coach/report` 생성 · 진입은 **홈**(코치 탭 F006 전) |
| FR-141 · 142 | **미착수** | 추천 근거 상세 |
| FR-143 | **pass(코드)** | 추천이 막히면 상단 "표본이 쌓이는 중" · 오류 경계로 보내지 않음 |
| FR-144 | **pass(코드)** | `signalTypes` 매핑 4종 · 없으면 이름 생략 |
| 후보 목록 | **그리지 않음** | 3종 세트 없는 추천 — 공통 수용 기준 1. `@repo/core/coach` 사본에서 필드 제외 |
| 375px | **미검증** | 브라우저 실측 불가(Chrome 확장 미연결) |

**로그인 상태 렌더 전부 미검증**이다 — 위 "pass(코드)" 는 타입 · 빌드 · 코드 대조까지다.


## 7. 슬라이스 15 후속 — 디자인 · 진입 · 행 링크 · SEO (2026-09-23)

| FR | 판정 | 근거 |
|---|---|---|
| FR-140 진입 | **개정** | 홈 → **투자 화면 제목 줄** `내 코치 리포트 ›`(사용자 결정) |
| FR-119 ⑦ [상세 분석 보기] | **개정 · 삭제** | 행 hover = 미리보기, 클릭 · Enter = 상세, 종목 이름은 진짜 링크(`useDetailLink`). 실측: 패널 버튼 0 · 클릭 → `/investments/BTC?mode=long_term` · 표 링크 100 |
| FR-131 머리 | **pass** | 서버 컴포넌트 — HTML 에 `<h1>` 종목 · 가격 · 지표. "심리 온도" 칸은 뺐다(코치 판단 = 토큰 필요) |
| 디자인 | **pass(실측)** | 참고 화면 12페이지 계산 스타일 실측 → `shared/ui/surface.css`. 리포트 1440 · 375 가로 넘침 0 |
| 리포트 로고 | **pass** | 보유 · 주의할 점 종목 자리에 로고(시세 목록 `logoUrl`, 없으면 이니셜) |
| 이동 · 뒤로 가기 간헐 실패 · 복귀 레이아웃 | **미검증** | 로그아웃 6회 왕복: 실패 0 · 표 폭 1px 흔들림. 핫 리로드 의심 — **QA 단계**(사용자 결정) |

## 8. F009 슬라이스 0 — C04 라벨 (FR-163, 2026-09-24)

| FR | 판정 | 근거 |
|---|---|---|
| FR-163 "가장 나빴던 수익률" | **pass** | `@repo/core` `symbolCoach` · `coachReport` 타입, `JudgmentDetail` · `RecommendationCard`, `messages.ts` 라벨. 웹 소스에 "최대 낙폭" 0건 |
| 게이트 | **pass** | `pnpm check-types` · `pnpm lint` · `pnpm test` · `pnpm build`(web · web-tax) 전부 성공 · `layer-check` 3파일 exit 0. `@repo/ui` 무변경이라 Storybook 빌드 생략 |
| 화면 실측 | **미검증** | 판단이 열린 카드는 로그인 + 표본 20 이 필요하다. 아래 표 |

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 인증된 HTTP 응답 실측(서버 · BFF 경유) | 로컬 서버 · BFF 는 떠 있지만 이번 세션에서 로그인 토큰을 만들 수 없었다. 도메인 · 뷰모델 단위 테스트로만 확인 | 사용자가 로그인한 화면에서 코치 카드 확인 시 |
| 실제 MDD(시간순 자산 곡선) | 이번엔 이름만 바로잡았다. 판단 표본은 서로 겹치는 기간이라 한 곡선으로 이을 수 없다 | F009 슬라이스 1 `DecisionOutcome` — 사용자 거래로 곡선이 생길 때 |

## 9. F009 슬라이스 0 — C05 유효시간 문구 (FR-164, 2026-09-24)

| FR | 판정 | 근거 |
|---|---|---|
| FR-164 | **pass** | `messages.ts` `validity` 두 키. 웹 소스에 `5m_24h` · `1w_1y` 0건 |
| 게이트 | **pass** | `pnpm check-types` · `lint` · `test` · `build`(web · web-tax) · `layer-check` |

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 인증된 HTTP 응답 · 화면 문구 실측 | 이번 세션에서 로그인 토큰을 만들 수 없었다 — 단위 · 뷰모델 테스트로만 확인 | 사용자 로그인 화면 QA |
| 25분 단타 전략 | 사용자 결정으로 만들지 않는다. 필요해지면 분봉 채점이 따로 있어야 한다 | 범위 밖(결정) |

## 2026-09-28 — F010 슬라이스 0 (FR-165)

| 확인 | 결과 |
|---|---|
| 타입 · 린트 | `@repo/core` vitest 26 · eslint · `apps/web` `tsc` · eslint(`entities/coach`) |
| 표시 규칙 | `excessWinRate` null 이면 칸 없음 · `formatSignedPoints`(0 → `0%p`, 음수 U+2212) · 실패사례 종목 · 수익률 폴백 |
| 미검증 | 화면 실측 — 로컬 표본 0 이라 두 카드 다 막힌 상태. `next build` 미실행 | 표본 20 뒤 `QA-001` 로그인 QA · **2026-11-17 `QA-001` →** Q-6 남음(날짜 게이트) — 청산 1건 계정으로 실값 경로는 확인(손실 비대칭 · 연속 · 시간대가 '표본 부족' 문구로 나옴) |

## 2026-10-28 — F000 웹 API 에러 정규화 (파일만 걸침)

| 항목 | 결과 |
|---|---|
| `entities/market/model/chartTimeframes.ts` | 기간 탭 `period` 리터럴 → `ChartPeriod` |
| 검증 | check-types · lint · web · web-tax build · layer-check pass. 재시도 실측은 루트 `requirements/reports/checklists/F000-api-error-normalize.md` §2 |

미검증: 없음 — 판단 · 화면 무변경

## 2026-10-29 `formatCoveredRatio` 추가

- 기존 `formatRatio` · `formatSignedRate` 등 무변경 — 소비처 2줄만 새 함수로. `pnpm check-types` · `lint` · `test` · `test:layer-check` · `web` · `web-tax` 빌드 · 임시 사용자 실화면 "99%"

## 2026-10-29 REQ 전수 조사

- 머리 정정 블록: FSD 표의 `ReasonList` · `SignalTrackRecordBadge` · `FailureCaseAccordion` · `CandidateList`  / FR-140 진입점은 `/coach` 탭이 아니라 투자 화면 제목 줄 링크(`widgets/market-board/ui/MarketBoard.tsx`) — `/c / FR-119 ⑦ 버튼은 지워졌다(`coach-panel/ui/CoachPanel.tsx`) — 행 클릭으로 이동 / FR-132 기간 탭은 6개가 아니라 **5개**(1m · 5m · 15m · 1h · 1d, `entities/market/model/chartTimeframe / "지금 `MarketPreview` 에는 헤더 · 차트 · 게이지 · 뉴스만"은 지난 일 — K절 패널(`widgets/coach-panel`, `ZoneSumm

## 2026-10-29 — F004 슬라이스 16 주문 전 체크 (FR-50~54 · FR-131 · FR-150~156)

| FR | 구현 | 확인 |
|---|---|---|
| FR-150 · 53 | `features/run-preflight` — 주문 버튼 · 외부 링크 0, 끝 문구 한 줄 | 실화면 |
| FR-151 | 진입가 = 현재가 한 번(실시간 → 공개 시세) · 목표가 빈칸 | 실화면 진입가 채움 · 빈 목표가 안내 |
| FR-152 · 54 | 금액 칩 4 + 직접 입력 · 전액 없음 | 실화면 |
| FR-153 | 손절 칩 비율 그대로 `stopLossRate` | 요청 본문 · 서버 `stopPrice` |
| FR-154 | 비중 + 상한 배지 · 최대 손실 · 보유 코인 대비 · 목표 도달 시 손익 · 손익비 | 임시 사용자 실데이터 손 계산 일치. 목표 도달 시는 같은 날 후속(`SRV-REQ-025` FR-65)으로 닫힘 |
| FR-155 · 131 | 상주 카드 · 좁은 폭 바텀시트 · Hero 해시 링크(스크롤 + 제목 포커스) | 1440 · 390 앱 웹뷰 |
| FR-51 · 52 · 156 | 상한 초과 = 배지 + 한 줄 | 실화면 |

검증: `pnpm check-types` · `lint` · `test` · `test:layer-check` · 훅 사후 실행 · web · web-tax build · axe 카드 0건. 상세는 루트 `requirements/reports/checklists/F004-fe-preflight-check.md`.

| 미검증 · 범위 밖 | 사유 | 언제 닫히나 |
|---|---|---|

### 2026-10-29 후속 — FR-154 목표 도달 시 손익

- 실화면(1440): 목표 1.2억 → "목표가 120,000,000원 도달 시 +36,449원(+12.1%)" · 손익비 2.43 / 목표 1억 → "−19,626원(−6.5%)" · 손익비 0 / 비움 → 안내 한 줄. check-types · lint · test · layer-check · 훅 · web · web-tax build

### 2026-10-29 후속 — 미검증 닫음

- 실시간 현재가: 로컬에 BFF WS(4002) · 시세 워커가 꺼져 있던 것이 원인(코드 아님). 켜고 BTC 프레임 22개 · [현재가] = 최신 WS 값(107,745,000) 확인
- 국내 주식 상세: `FE-REQ-041` FR-35 · 분모 문구 자산군별
- 남은 미검증: 없음(소유자 실계정 화면은 `QA-001` — 같은 경로를 임시 사용자로 확인) **2026-11-17 `QA-001` →** 닫힘 — 임시 계정을 소유자 목록에 넣은 별도 서버(같은 코드 · 같은 DB)로 실로그인 7화면 오류 0

## F004 슬라이스 17 — 판정 근거 상세 (2026-10-30)

| FR | 구현 | 확인 |
|---|---|---|
| FR-141 | `entities/coach/ui/SignalEvidence.tsx` · `widgets/coach-console/ui/SignalEvidence.tsx` · `pages/coach/ui/SignalEvidencePage.tsx` · `app/coach/signals/[signalType]` | 실화면 `scalp.wait` 47회 · 55% · −1.7% · −9.6% · 막대 38 · 9 · `sr-only` 표 |
| FR-142 | `SignalCaseColumns` | 1440 같은 너비 두 칸 · 390 위아래 · 접기 0 |
| FR-144 | `signalTypeLabel` | 없는 키 → "기록 없음", 코드 원문 0 |
| 상태 | 로그아웃 · 로딩 · 실패(route 500) · 분포 `null`(route) · 표본 부족 | 각 문구 확인 |
| 접근성 | 새 글 neutral 700 | axe 새 요소 0(공용 `backLink` 1건은 리포트 기준선과 같음) |

검증: `pnpm check-types` · `pnpm lint` · `pnpm test` · `pnpm test:layer-check` · 훅 사후 실행 15파일 0 · web · web-tax build. 상세는 루트 `requirements/reports/checklists/F004-fe-signal-evidence.md`.
미검증: RN push → `RN-REQ-020`~`023`(앱 미착수). 국내 주식 그룹 화면은 같은 날 닫음 — 임시 사용자 토큰에 소유자 이메일, 1440 · 390 · 독립 재계산 같음 · 비소유자 노출 0(루트 체크리스트 후속).

## 2026-10-30 — F000 종목 검색 · 추적 자산 상한 (파일만 걸침)

- 파일만 걸침 — 투자 화면 머리 코치 리포트 링크 옆에 검색 링크(같은 스타일 `reportLink`). 리포트 진입 무변경
- 확인: 실화면 두 링크

미검증: 없음 — 판단 무변경

## 2026-10-30 — F004 슬라이스 18 설정 화면

| FR | 구현 | 확인 |
|---|---|---|
| FR-80(개정) | `features/edit-coach-profile/ui/CoachProfileForm.tsx` — 기본 모드 세그먼트 · 매도 돌아보는 기간(1~168 정수) · `widgets/settings-panel` 내 기준 링크 | 실화면: 임시 사용자 단타 · 24 → 장기 · 48 저장, PATCH 본문 `{"defaultMode":"long_term","panicSellWindowHours":48}`(바꾼 칸만) · 새로고침 뒤 유지 |
| FR-80 범위 밖 3필드 | 칸 없음 · `@repo/core` `CoachProfileSettings` 에도 싣지 않음 | 서버 소비처 grep 0건(`riskTolerance` · `rebalanceBand` · `notificationLevel`) |
| FR-81 | 기본 모드 = 종목 판단 첫 모드 | 저장 뒤 `/investments/BTC`(주소에 모드 없음) → 장기 선택 |
| FR-82 | `useEditCoachProfile` — 설정 캐시 갱신 + `symbolAll` · `report` 무효화 | 코드 · 위 실화면 |
| 입력 검증 | 범위 밖 · 빈 칸이면 요청 0 | `500` 입력 → 오류 문구 · PATCH 0건. 서버도 400 |
| 상태 | 로그아웃 · 로딩 · 조회 실패 · 저장 실패 · 모르는 값 | route: GET 500 → "설정을 불러오지 못했어요" · PATCH 500 → 입력 유지 + 실패 문구 · `defaultMode` 모르는 값 → 그 칸만 "불러오지 못했어요" |
| 접근성 · 폭 | 세그먼트 `radiogroup` 이름 · 시간 칸 `label` | axe 1440 · 390(앱 웹뷰): 새 요소 0. 남은 3건은 기존 공용(`panelDescription` · `@repo/ui` 세그먼트 미선택 글자 · 매입가 토글 설명) — `/search` 기준선도 3건. 가로 스크롤 0 |

검증: `pnpm check-types` · `pnpm lint` · `pnpm test`(core 51 · ui 43) · `pnpm test:layer-check` · 훅 사후 실행 38파일 0 · web · web-tax build(`/settings` 130 kB). 상세는 루트 `requirements/reports/checklists/F004-fe-coach-profile-settings.md`.
수정 커밋 `3710bb79`: 390 앱 웹뷰에서 설명 · 내 기준 링크 줄이 단어 중간에서 꺾임 → `keep-all`(`CoachProfileForm.css.ts` · `SettingsPanel.css.ts`). 수정 뒤 모노레포 전체 재검증(빌드 2 · 테스트 · 타입 · 린트 · 레이어) 통과 · 훅 사후 실행 2파일 0.
미검증 · 범위 밖: 범위 밖 3필드(서버 소비처가 생길 때) · RN 설정 화면(`RN-REQ-020` FR-70, 앱 착수 때) · 공용 스타일 대비 3건(`@repo/ui` 대비 정리 REQ).

## 2026-10-30 — F004 슬라이스 19 차트 1주 탭

| FR | 구현 | 확인 |
|---|---|---|
| FR-132 기간 탭 6개 | `entities/market/model/chartTimeframes.ts` `1w` · `messages.ts` `"1주"` | 실화면(3100 빌드본) 1440 · 390(앱 웹뷰 UA): 탭 6개 한 줄 · 1주 누르면 `period=week&unit=1&count=200` · 날짜 축 · "실시간 아님" · 가로 스크롤 0 |
| FR-132 오버레이 | 기간 무관 | 임시 사용자 로그인 · `?mode=short_term` · `long_term` 1주: 관찰 구간 띠 + 3선 + `예측 아님` 2곳 |
| 실패 | 기존 차트 실패 분기 | route `period=week` 500 → "차트를 불러올 수 없습니다." · 1일로 바꾸면 복구 |

임시 사용자는 확인 뒤 삭제(users 5 → 6 → 5). `RN-REQ-020` FR-105 · `RN-REQ-023` 은 이미 6탭 — 변경 없음(서버 `week` 가 생겨 앱도 막힘 없음).
미검증 · 범위 밖: 국내 상세 1주(`FE-REQ-049` FR-10 코인 · 국내 같은 차트 패널) · RN 1주 탭(`RN-REQ-020` FR-105, 앱 착수 때).

## 2026-10-30 — F004 슬라이스 20 주의할 점 종목별 칩

| FR | 구현 | 확인 |
|---|---|---|
| FR-166 칩 | `entities/coach/ui/ReportRiskList.tsx` · `messages.ts` `risksFilterLabel` · `risksFilterAll` (`13900cd8`) | 3100 dev · route 고정 리포트(BTC 2 · ETH 1 · 종목 없음 1): 칩 "전체 · 비트코인 · 이더리움"(아이콘) · 전체 4줄 → 비트코인 2줄(`aria-pressed` true) → 전체 4줄 · severity 순 유지 |
| FR-166 칩 없음 | 종목 하나 | route 고정 리포트(BTC 2): 칩 묶음 0 · 목록 2줄 |
| 접근성 | `role="group"` + 이름 "주의할 점 종목별로 보기" · 칩 `aria-pressed` | Playwright 역할 · 이름으로 찾음 |

미검증 · 범위 밖: 로그인 실계정 리포트(`QA-001` — 소유자 리스크가 실제로 여러 종목인지) · RN(`RN-REQ-020`, 앱 착수 때). **2026-11-17 `QA-001` →** 닫힘 — 임시 계정을 소유자 목록에 넣은 별도 서버(같은 코드 · 같은 DB)로 실로그인 7화면 오류 0

- fix(2026-10-30, 같은 슬라이스): `ReportRiskList` 에 `"use client"` — `useState` 가 생겼는데 지시문이 없었다(`fsd-entities.md` "barrel 로 노출되는 상호작용 잎에 직접"). 부모 위젯이 클라이언트라 빌드는 통과했었다. fix 뒤 모노레포 전체 재검증: check-types 5/5 · lint 5/5 · test core 51 · ui 43 · layer-check 8/5 · build web · web-tax 통과

## 2026-11-02 — 파일만 걸침 (F008 해설 근거)

- `ExplainCard.tsx`(이 REQ 가 머리 주석 주인) 출처 칩이 원문 링크 + 게시 시각(주인 FR 은 `FE-REQ-038` FR-7). 이 REQ 화면 구조 무변경. `pnpm check-types` · `lint` · `web build` 통과

미검증: 없음(화면 확인은 `FE-REQ-038` 표).

## 국내 탭 요약 띠 (F011, 2026-11-02)

- 변경: 파일만 걸침 — `pages/investments/ui/InvestmentsBoard.tsx` — 머리 띠를 `renderLead(assetClass)` 로 주입(자산군 탭마다)
- 검증: `check-types` · `lint` · `test`(core 55 · ui 43) · `test:layer-check` · 훅 사후 실행 exit 0 · `web`(154 · 137 kB) · `web-tax` 빌드 · 실화면 3000 국내 · 코인 탭
- 미검증 · 범위 밖: 없음

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`) · 투자 코치 설정 `/settings` → `/coach/settings`(셸 `/settings` 는 링크 목록)(`08a3aabf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 51개(경로 이동 내용 무변경 31 · 수정 19 · 추가 1 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 앱 내비게이션

- 투자 화면이 놓던 `ProfileMenu` 를 지웠다 — 머리 프로필은 zone 공용 `AppShell` 머리(`e0bce695`). 시세 보드 · 코치 패널 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행 · Storybook · 실화면(5화면 × 5폭 · 앱 웹뷰 · WebKit) — `salt-microFe/requirements/reports/checklists/FE-REQ-054.md` §2

- 2026-11-03 MONEY-S1b `7d22f6a1` — 주문 전 체크 칸(금액 원 · 진입 · 목표 가격). 화면(3002 `/investments/BTC`): "1,234.5" 받음 · "1000·5" · "1000 5" 거절 + 칸 오류 · "１２．５" → 12.5 · 원 칸은 소수 거절 · 페이지 오류 0. 모노레포 · zone 5 빌드(`/investments/[symbol]` 139 kB · `/coach/settings` 135 kB)
- 2026-11-03 `2bcea756` — 화면(3002 `/investments/BTC`): 칸 5개 거절 → 칸 오류 · 정상 → 받음 · 칩 → 100,000 · 오류 지움 · 현재가 버튼 2개 → 값 · 오류 지움 · 페이지 오류 0. zone 빌드(`/investments/[symbol]` 140 kB)


## 2026-11-05 — FE-REQ-013 FR-80 2단계 쿠키 세션

- 파일만 걸침 — `packages/domain-invest/src/features/run-preflight/ui/PreflightCard.tsx`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- 확인: check-types · lint · test · zone 4 빌드 · 훅 사후 실행 · 실스택 — `salt-microFe/requirements/reports/checklists/FE-REQ-013.md` 2026-11-05


## 2026-11-05 — FE-REQ-013 FR-80 2단계 확인 단계(주석 정정)

- FE-REQ-013 FR-80 2단계 확인 단계: 이 REQ 가 주인인 화면 파일의 낡은 이유 주석("토큰이 `localStorage` 라 클라이언트")에 정정 문장(`95829941`, 주석만 · 동작 0). 서버 조회 이관은 `FE-REQ-013` FR-81(국내 주식은 약관상 대상 아님). 루트 `requirements/specs/done/F000-cookie-session-slice.md`
- 확인: lint · check-types(web · domain-invest) · 훅 사후 실행 · 실화면(해당 화면 200 · 401 미해결 0 · 수화 오류 0)

## 2026-11-09 — F016 단계 C

| 항목 | 결과 |
|---|---|
| `MarketPreview` 에 "왜 떨어졌을까?" 한 줄 · 국내 오늘 소식(코인 뉴스와 같은 카드) — 코인 블록 무변경(F016 단계 C) | 반영 · 영역 검증 전체 통과 |

루트 체크리스트 `requirements/reports/checklists/F016-C-move-split-facts.md`

## 2026-11-10 — 투자 머리 메뉴 · 레일 복원 · 포트폴리오(주인 `FE-REQ-069`)

- 확인은 `FE-REQ-069` 체크리스트(실화면 24칸 · 넘침 0 · axe 0 · 운영 빌드 · zone 전환 9/10)

## 2026-11-10 — F018 걸침

  - `salt-microFe/packages/domain-invest/src/entities/coach/model/messages.ts` — 유리막 칸 이름 · 안 쓰게 된 "로그인하면 …" 문구 정리
  - `salt-microFe/packages/domain-invest/src/pages/investment-detail/ui/InvestmentDetailPage.tsx` — "국내 소유자 전용" 주석 정정(`ADR-011`)
  - `salt-microFe/packages/domain-invest/src/widgets/coach-panel/ui/CoachPanel.tsx` — 사람 · AI 칸 유리막(`SignInRequired`)
  - `salt-microFe/packages/domain-invest/src/widgets/symbol-analysis/model/messages.ts` — 유리막 칸 이름 · 안 쓰게 된 "로그인하면 …" 문구 정리
  - `salt-microFe/packages/domain-invest/src/widgets/symbol-analysis/ui/SymbolAnalysis.tsx` — 사람 · AI 칸 유리막(`SignInRequired`)

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)


## F017 v2 단계 1 — 판단 막지 않음 (2026-11-10, `feat/f017-s1a-judgment-caveats`)

| 항목 | 결과 | 근거 |
|---|---|---|
| FR-114 · 135 — 판단 늘 · 꼬리표 문장 · 해설 막지 않음 · 빈 사례 줄 | 충족 | `pnpm check-types` 13/13 · `lint` 13/13 · `test`(core 295 · ui 63) · 투자 zone 운영 빌드(worktree, `/investments/[symbol]` First Load 153 kB) · 레이어 훅 사후(음성 대조 exit 2) · 실화면 1440(셸 3000 경유 · 임시 토큰): BTC 장기 · 005930 장기 · 단타 — 판단 보임 · 채움 문장 · 결함 문장 · 빈 사례 줄 |

| 미충족 · 미검증 | 사유 | 언제 닫히나 |
|---|---|---|
| 3종 결함 ~~160~~ → **6**(1b 2026-11-10 — 코인 · 국내 단타 과거 검산 `signal-skill@1` `f38ca6ae` · 국내 단타 원장 `326a0553`, 서버 150요청 · 300모드 실측). 남은 6 = 코인 장기 피하기 — 과거 검산 판단 날 8 < 등록 10(본 기간 뒤 9-29 ~ 만기가 온 판단만) | 규칙을 고른 기간(2018 ~ 2026-09)은 등록상 화면에 못 쓴다 — 날이 쌓이길 기다림(숨기지 않고 결함 꼬리표) | ~~판단 날 ≥ 10 이 차면 `npm run judgments:signal-skill -- --write` 재실행 — 코인 장기 격자상 11월 중~~ **닫힘 2026-11-26** — 재실행(코인 장기 피하기 판단 날 15 · 표본 32 · 빗나감 2), 이후 `backfill.sh` 가 7일마다 자동(`OPS-002`) |

## F017 v2 단계 1b — 3종 채움 · 국내 단타 원장 (2026-11-10, `feat/f017-s1b-triad-backfill`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 과거 검산 문구 | 충족 | `pnpm --filter @repo/domain-invest check-types` · `lint` · 실화면(Chrome · 셸 3000 · 임시 토큰): ETH 장기 "94회 · 모의" · 005930 단타 "14,859회 · 모의" · 콘솔 404 셋은 소유자 전용 전망(`ADR-003` 설계 — 무관) |

## F017 단계 1c (2026-11-11, `feat/f017-s1c-collection`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | `messages.ts` · `JudgmentSummary` — 관망 "규칙이 신호를 내지 않았어요" · 본 값 한 줄 · 근거 수에 관측(`FE-REQ-064` FR-1, `80d82128`) · 영역 검증 |

## F017 v2 단계 2 점검 (2026-11-11, `feat/f017-s2-checks-plain-line`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | `CoachPanel.tsx` AI 패널 맨 위에 `TradeCheckCard`(판단 조회를 기다리지 않는 자기 조회). 기존 패널 구성 무변경 · `pnpm check-types` · `pnpm lint` · `pnpm test`(core 298 · ui 63) · `pnpm test:layer-check` · 실화면(패널 · 코인 상세 · 국내 상세 · 390 웹뷰 · 로딩 · 실패) · 운영 빌드 첫 로드 증가 0 |

## F017 v2 단계 3 해설 늘 (2026-11-11, `feat/f017-s3-explain-always`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 상세 분석 해설 칸 | 충족 | `SymbolAnalysis.tsx` · 실화면 BTC(사실표 단) · 이전 · 없음 · 실패 · 느림 |

## F017 v2 단계 4 등급 (2026-11-11, `feat/f017-s4-grade`)

| 항목 | 결과 | 근거 |
|---|---|---|
| 이 REQ 에 걸린 몫 | 반영 | `salt-microFe/packages/domain-invest/src/entities/coach/model/messages.ts` — 등급 문구 `tier`(글자 셋 · 참고 이유 다섯 + 계산 못 함 · 검증됨 · 주의 문장 — '실력 있음' 같은 말 0). 주인 `FE-REQ-064` FR-1 |
| 영역 검증 | 통과 | 서버 build · lint · test 1219 · test:layer-check / BFF test 449 · build / FE check-types · lint · test · test:layer-check / 예측 ruff · pyright · lint-imports · pytest · leakage |
| 이 REQ 의 기존 계약 | 변화 없음 | 칸을 더하기만 했다 — 지우거나 바꾼 필드 0 |

## F017 v2 단계 5 시나리오(`feat/f017-s5-short-direction`) (2026-11-11)

| 항목 | 결과 | 근거 |
|---|---|---|
| 문구 | 충족 | `moreSummary` 한 줄 · 타입 · lint 통과 |

## F017 v4 순서 1a 짝 (2026-11-13) — 이 REQ 가 머리 주인인 파일

루트 `requirements/specs/in-progress/F017-v4-stage1-panel-slice.md` · 체크리스트 `requirements/reports/checklists/F017-v4-stage1-panel.md`

| 바뀐 것 | 확인 |
|---|---|
| `symbol-analysis` 문구 표 — 유리막 이름 `scenario` 더함 · "자세히" 요약에서 시나리오 뺌(오른쪽 열에 늘) | 서버 build · lint · test 1325 · layer-check / BFF build · test 481 / FE check-types 13/13 · lint 13/13 · test(core 298 · ui 63) · 레이어 훅 사후(대조군 둘 exit 2 → 23파일 0) · 실스택(BFF 4001 — 비소유자 · 소유자 시험 토큰, BTC · 005930) · 실화면 1440 · 390 앱 UA |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 없음 | — | — |

## F017 v4 1e 짝 (2026-11-13, `feat/f017-v4-s1d-coach-panel`)

| 항목 | 상태 | 근거 |
|---|---|---|
| `JudgmentDetail.tsx`(머리 주인) `showTrack`(기본 켬) — 패널이 성적을 그리는 자리에서 끈다(같은 숫자 두 번 금지) | 충족 | 주인 REQ 체크리스트(`FE-REQ-064` · `BFF-REQ-052`) |

## 2026-11-17 — F017 v4 순서 6 화면 정리(파일만 걸침)

- 상세 분석 4블록 + 펼침으로 다시 짬 — 판단 카드 · 단타/장기 스위치(`?mode=`) · 구간 선 · 띠 · 범례 · 하단 고정 면책을 뺐고, 차트 위 선은 틀리는 선 하나(`invalidationToPriceLines`). 미리보기도 원인 · 틀리는 선 · 시나리오 한 칸으로(F017 v4 순서 6 · `FE-REQ-064` FR-12). FR-111 의 모드 주소는 기간 탭 `?horizon=` 이 대신
- 확인: `pnpm check-types` · `lint` · `test` 통과 · 투자 zone 운영 빌드 · 실화면 1440 · 390 · 360(임시 사용자 실로그인) — 본문 `FE-REQ-064` 체크리스트 같은 날 절
- 미검증: 없음(이 REQ 몫)

## 2026-11-18 F006 포지션 2단계(`feat/f006-position-trades`, 파일만 걸침)

- `run-preflight` `PreflightCard.tsx` — 좁은 화면 훅 `useNarrowViewport` 를 `@repo/web-shared/lib` 로 내림(거래 시트가 두 번째 소비처). 동작 무변경 — 390 상세에서 시트 열림 실측
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 루트 체크리스트 `requirements/reports/checklists/F006-position-trades.md`

## 2026-11-18 F006 알림 화면(`feat/f006-alerts-screen`)

- `satisfies Record<CoachMode, string>` 유지 · 투자 zone 빌드 통과
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 루트 체크리스트 `requirements/reports/checklists/F006-alerts-screen.md`

## 2026-11-19 `FE-REQ-047` 데스크톱 틀이 걸침

- 코치 리포트 · 판정 근거 · 코치 설정 페이지 틀을 `PageFrame` 으로(가운데 1536 → 가득 찬 폭) + 투자 오른쪽 사이드
- 확인은 `FE-REQ-047` 체크리스트 2026-11-19 절(실화면 1440 · 900 · 390 앱 UA · 영역 검증 · zone 다섯 빌드)

## 2026-11-19 시세 목록 흰 패널

- 1440 실화면 `/investments` · `?asset=kr_stock` — 패널 흰색 · 표 · 요약 띠 경계 사라짐. 포트폴리오는 패널 그대로
- 린트 · 타입 통과

## 2026-11-19 — `FE-REQ-049` 상세 재설계 걸침

- `FE-REQ-049` 상세 재설계가 걸침 — 상세 머리(`SymbolHeader`)를 2줄(88px)로 · 범위 막대 컴포넌트 · 주문 전 체크 해시 링크는 그대로(1280 미만은 "내 거래" 탭을 연 뒤 같은 카드)
- 확인: `pnpm check-types` · `lint` · `test` · zone 5 운영 빌드 · 실화면 1920 · 1440 · 1280 · 1024 · 390 앱 UA(임시 소유자 계정) — 본문 `FE-REQ-049` 체크리스트 같은 날 절 · 루트 `requirements/specs/done/F000-detail-redesign-slice.md`
- 미검증: 없음(이 REQ 몫)

## 2026-11-20 시세 등락 기준 걸침

- [x] 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0 — 확인은 `salt-microFe` 짝 REQ 체크리스트(`SRV-REQ-061` · `FE-REQ-075`)
