# SALT 현재 기능 맵

> **v2 대체 (2026-11-10, `FEATURE-017` v2 · `ADR-010` v2)** — 종목 판단은 숨기지 않는다: 판단 · 관측 · 성적 · 실패사례는 늘 나가고 예전 막힘 사유는 꼬리표 `caveats[]`. 3종은 늘 다 있어야 한다 — 비면 막지 않고 과거 검산으로 채운다. 이 문서에서 바뀐 곳: 제품 방향 3종 줄 · FEATURE-004 행 · FEATURE-017 행 (아래 그 자리에 표시). 저장 추천 카드 게이트 · 전망 게이트는 그대로.

Last audited: 2026-05-25
Direction updated: 2026-09-08 (아래 '제품 방향 재정의' 참조)
Requirements mapped: 2026-09-10 (아래 '요구사항 지도 반영' 참조)

이 문서는 `salt-microFe/**`, `bff/**`, `salt-server/**`, `salt-server/prisma/schema.prisma`를 기준으로 작성한 기능 인벤토리다. 상태는 코드 구조와 route/model 존재 여부 기준이며, 실제 UX 완성도는 기능별 기획서에서 추가 검증한다.

관련 상세 보고서:

- `pm/reports/feature-audits/2026-05-24-investment-backend-report.md` — 증권/투자 파트 현재 기능 상세 보고서

> ⚠️ 아래 '기능 인벤토리'는 **2026-05-25 기준 실제 코드 상태**다. 2026-09-08에 제품 방향이 재정의되었고 제거/신규 결정이 내려졌으나 **아직 코드에 반영되지 않았다.** 결정 내용은 문서 하단 '제품 방향 재정의 (2026-09-08)' 절과 각 FEATURE 기획서를 참조한다.

## 시스템 구성

```mermaid
flowchart LR
  User[사용자] --> Shell[shell app<br/>host:3000]
  Shell --> Goals[goals remote<br/>3001]
  Shell --> Investments[investments remote<br/>3002]
  Goals --> BFF[BFF REST/WS<br/>4001/4002]
  Investments --> BFF
  BFF --> Server[SALT Server<br/>4000]
  Server --> DB[(PostgreSQL/Prisma)]
  BFF --> Upbit[Upbit WebSocket]
  Server --> External[News/Upbit/External APIs]
```

## 기능 인벤토리

| 기능 | 상태 | 프론트 | BFF | 서버 | 데이터/Worker | 메모 |
|---|---|---|---|---|---|---|
| Shell/Home | Partial | `apps/shell/src/pages/home`, Home/Header/Tips components | `GET /api/app/home` | `GET /api/dashboard`, user dashboard | `User`, points/achievements | 홈 aggregation 의도는 있으나 FE-BFF 연결 상태 추가 확인 필요 |
| 인증 | Partial | shell auth store/hooks/mock, API constants | proxy `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/me` | `/api/auth/*` | `User`, JWT utils | 실제 로그인 화면/폼 노출 상태 추가 확인 필요 |
| 사용자 프로필/포인트/업적 | Backend Only | shell auth/user state 일부 | proxy `/api/users/*` | `/api/users/profile`, points, achievements, dashboard | `User`, `PointTransaction`, `UserAchievement` | 프론트 화면 연결은 제한적으로 보임 |
| 목표 저축 | Partial(2026-11-03 S1a) | `apps/web-savings` `/goals` · `/goals/new` · `/goals/[id]`(`packages/domain-savings`) | `/api/app/savings/*`(옛 `/api/goals*` 410) | Kotlin `savings` `/api/savings/*` | `savings.goal` · `deposit` · `projection_issued` | 목록 · 만들기(계산기) · 상세 · 적립 · 나눠 넣기 실화면 확인(2026-11-03). 저울 · 재미 · 오늘 돈 등은 S1b |
| 목표 계좌 선택 이벤트 | Frontend Only | goals add form, `@repo/message-event-bus`, `ACCOUNT_SELECTED` | 없음 | 없음 | 없음 | MFE 간 계좌 선택 연동 의도. 은행/계좌 API는 확인 필요 |
| 데일리 미션 | Backend Only | README/제품 설명에는 존재 | proxy `/api/missions*` | `/api/missions*` | `DailyMission`, `UserMissionProgress`, points | 프론트 노출 화면 추가 필요 |
| 투자 시장 목록 | Implemented | investments `/investment`, MarketPreview/RealtimeInvestment/hooks | proxy `/api/investment/market/overview` | `GET /api/investment/market/overview` | `MarketAsset`, BFF price cache | FE API constants가 BFF 4001을 직접 사용 |
| 투자 시장 요약 띠 | Implemented | ~~`apps/web`~~ `packages/domain-invest`(2026-11-02 투자 zone) `widgets/market-board` `MarketSummaryStrip` (2026-09-22, `FE-REQ-037`) | `GET /api/app/market/summary` · WS `price_update.change24hAmount` | `GET /api/investment/market/summary` (설정 `MARKET_SUMMARY_*`) | `MarketAsset` 저장 시세 · 거래소 5분봉(1분 캐시) | 종목 · 태그 · 등락 금액은 서버가 정한다. 사유 태그 · 지수 · 일정 없음 |
| 실시간 투자 가격 | Partial | investments WebSocket client/hooks | WS `ws://localhost:4002`, subscribe/unsubscribe | price update internal API | BFF Upbit WS(관심 목록 · 보유 가격), 서버 `market-price-update` 잡(`market_assets`), 캔들 수집 | 두 경로가 쓰는 테이블이 다르다 — 중복 아님(2026-10-30 `F000-legacy-cleanup`) |
| 투자 차트 | Partial | TradingViewChart, chart preview hooks | proxy `/api/investment/crypto/:symbol/chart` | chart endpoint, price history | `PriceHistory`, `TechnicalIndicator` | period 오타(`miniute`) 등 계약 정리 필요 |
| 관심 종목 | Backend Only | investments API 일부 가능성 | proxy `/api/investment/watchlist` | watchlist CRUD | `InvestmentWatchlist` | 프론트에서 명시 UI 확인 필요 |
| 포트폴리오 | Backend/BFF Only | 투자 앱에 MyInvestments UI 일부 | `/api/app/portfolio`, proxy 일부 없음 | `/api/portfolio*` | `PortfolioTransaction`, `PortfolioHolding`, performance service | FE 연결/입력 플로우 추가 확인 필요 |
| 시장 인텔리전스 | Partial | MarketIntelligencePreview | proxy `/api/market-intelligence/:symbol/dashboard` | `/api/market-intelligence/:symbol/*` | `MarketSentiment`, `WhaleTransaction`, alerts | dashboard/sentiment/smart-money/whale API 존재 |
| 투자 인사이트 | Backend Only | 확인된 프론트 UI 제한 | proxy 일부 없음 | `/api/investment-insight/*` | `InvestmentInsight`, insight worker | ranking/generate/feedback류 route 존재. 상세 route 추가 파악 필요 |
| AI 투자 코치 | Backend/BFF Only | PM prototype 있음, 실제 투자 앱 UI 미연결 | proxy `/api/ai-coach/generate`, `/api/ai-coach`, app `/api/app/ai-coach/preview`, `/detail`, `/profile`, `/feedback`, `/explain` | `/api/ai-coach`, `/api/ai-coach/generate`, `/profile`, `/feedback`, `/explain` | `UserInvestmentProfile`, `InvestmentInsight`, Gemini explainer | 단타/장기 듀얼 판단, preview/detail, 프로필, 피드백, Gemini 기반 LLM 해설 계약 구현 |
| 외부 주문 전 체크 | Backend/BFF Only | PM prototype 있음, 실제 투자 앱 UI 미연결 | `POST /api/app/trade-preflight` | `POST /api/trade-preflight` | `PortfolioHolding`, `UserInvestmentProfile`, `MarketAsset` | 주문 실행 없이 손익비/최대손실/예상 비중/체크리스트 계산 |
| 행동 코치 | Backend/BFF Only | PM prototype 있음, 실제 투자 앱 UI 미연결 — 같은 판정이 코치 리포트 미러 "최근 행동" 줄에 보인다(F009 슬라이스 5) | `GET /api/app/behavior-coach` | `GET /api/behavior-coach` | `PortfolioTransaction` | 거래 기록 기반 과잉거래/패닉셀/추격매수 — 2026-09-27 부터 **요청 때 세고 저장 · 알림하지 않는다**(`InvestmentInsight` `behavior_analysis` 쓰기 삭제, F009 FR-21) |
| 거래 기록 · 계획 · 사이즈 계산 (F009) | Implemented (2026-09-24 슬라이스 3 · 09-27 슬라이스 6 진입 전 체크) | 종목 상세 `features/record-transaction` 거래 기록 카드(계획 접힘 · 서버 사이즈 결과 줄 · 진입 전 체크 — 본인 실수 태그 질문 + 프리모템, 기록만) · `entities/coach` "내 계획" 카드 | `POST /api/app/coach/trades`(거래 → 계획 조립) · `POST /size-check` · `GET · POST /plans` · `PATCH /plans/:id` | `POST /api/portfolio/transactions` · `/api/coach/size-check` · `/api/coach/plans` | `PortfolioTransaction`, `TradePlan`, `forecast.v_realized_vol` | 수동 입력 · 주문 없음 · 막지 않음. 손절 % 프리셋 · 손절까지 거리 보류. 실 토큰 확인 전 |
| 리스크 예산 게이지 · 시나리오 (F009) | Implemented (2026-09-24 슬라이스 3 · 09-27 슬라이스 6) | 코치 리포트 `widgets/coach-console` 리스크 예산 패널 · `features/set-risk-budget`(IPS 3문항 — 원/% · 한 종목 상한) · "내리면 얼마" | `GET · PUT /api/app/coach/risk-budget` | `GET · PUT /api/coach/risk-budget` | `UserInvestmentProfile` 예산 3필드 · `maxSingleAssetWeight`, `forecast.v_daily_close`(과거 구간) | 이번 달 손실 · 종목 집중도 · 회전율 + −10/−30/−50% · 2022-11 구간 손실(확률 없음). 포지션 화면이 없어 리포트에 둠. 매입가 숨김 화면 보류 |
| 월간 복기 (F009) | Implemented (2026-09-27 슬라이스 6) | 코치 리포트 `widgets/coach-console` "월간 복기"(`MonthlyReviewPanel`) — 달 고르기 | `GET /api/app/coach/review/monthly?month=` | `GET /api/coach/review/monthly` | `monthly_reviews`(스냅샷), `TradePlan`(오를 확률 · 체크리스트) | 월초에 지난달(KST) 것을 한 번 만들고 고치지 않는다(매일 06:40 + 부팅, 없으면 첫 조회). 미러 요약 · 기준 넘은 날(지금 설정 기준) · 오를 확률 Brier · 이번 달 한 가지(템플릿). LLM 없음 |
| 준수 판정 · 행동 미러 (F009) | Implemented (2026-09-27 슬라이스 4 서버 · 슬라이스 5 화면 · 슬라이스 7 연승 · 시간대) | 코치 리포트 `widgets/coach-console` "내 거래 미러"(`MirrorPanel`) · 청산별 태그 확정 `features/confirm-outcome-tags` · 거래 폼 엣지 없음 · 매도 프레이밍 한 줄 | `GET /api/app/coach/mirror` · `GET /api/app/coach/outcomes` · `PUT /api/app/coach/outcomes/:id/tags` · size-check `behavior` | `GET /api/coach/mirror` · `GET /api/coach/outcomes` · `PUT /api/coach/outcomes/:id/tags` · `PATCH /api/coach/plans/:id` `userAdherenceLabel` · size-check `behavior` | `TradePlan` 판정 열, `DecisionOutcome`, `forecast.v_daily_close`, `PriceHistory` 5분봉 | 6시간 멱등 배치(판정 · 결과 · 자동 태그 4종) + 요청 시 미러(준수율 · PGR/PLR · TWR vs 보유 · 태그 비용 · 엣지 없음 · 연승 · 연패 · 진입 시간대 · 요일 — S7). 막지 않음 · 수정 가능. 행동 알림(과매매 · 패닉 · 추격)은 저장 · 알림을 끄고 미러 "최근 행동" 줄로(FR-21) |
| 익절/손절 플랜 | Backend/BFF Only | PM prototype 있음, 실제 투자 앱 UI 미연결 | `GET /api/app/profit-plan` | `GET /api/profit-plan` | `PortfolioHolding` | 보유 종목별 손실 제한, 1차 익절, 추세 유지 단계 카드 |
| 신호 성과 | Backend/BFF Only | PM prototype 있음, 실제 투자 앱 UI 미연결 | `GET /api/app/signal-performance` | `GET /api/signal-performance` | `InvestmentInsight`, `PriceHistory` | AI 코치 신호 이후 가격 변화로 sample/winRate/avgReturn/maxDrawdown 계산 |
| 투자 알림 | Backend/BFF Only | 확인된 프론트 UI 없음 | `/api/app/alerts` | `/api/investment-notifications*` | `InvestmentNotification`, cleanup worker | unread/read-all/read count 존재 — `signal_update` 1종 · `messageCode` + `params`(문장 · 금액 없음, 2026-10-28 `notification` 컨텍스트) |
| 투자 피드 | Backend/BFF Only | 확인된 프론트 UI 없음 | `/api/app/feed` | `/api/feed` | insight/news 기반 | 앱 홈용 feed aggregation으로 보임 |
| 뉴스 | Backend Only | 확인된 프론트 UI 없음 | proxy 명시 없음 | `/api/news*` | `NewsArticle`, `NewsBookmark`, news crawler | list/trending/detail/bookmark/crawl 존재 |
| 대시보드 | Backend Only | shell home과 연계 가능 | app home aggregation 가능 | `/api/dashboard` | user/goal/portfolio/mission 집계 가능성 | FE 요구사항으로 명확화 필요 |
| MFE 이벤트 버스 | Implemented | shell/goals/investments shared package | 없음 | 없음 | `packages/message-event-bus` | 앱 간 런타임 통신 기반 |
| UI 디자인 시스템 | Implemented | `packages/ui` | 없음 | 없음 | Storybook/docs | 공통 Button/Input 등 UI 패키지 |
| 국내 주식 시세 · 분석 연동 (F011) | Partial | `/investments` 제목 아래 자산군 탭(코인 · 국내 주식) — 코인과 같은 표 · 필터 · 미리보기 · 관심 종목, ~~소유자만~~ 누구나(2026-11-10 `ADR-011`) · `/investments/{6자리}` 상세(noindex) · 상세 거래 기록(같은 폼 — 계획 · 크기 계산 포함 — 손절 손실 옆 하한가 · 과거 하위 1% 갭 두 줄(2026-10-26 슬라이스 7a) · 비용은 판 날의 거래세 + 수수료(7c) · 상세 판단 카드(근거 · 성적 · 틀렸던 때) — 라이브 20 전엔 5년 백테스트 모의 성적 라벨(7b) · 호가 단위 안내) · 상세 장기 판단 칸 · 성적표 자산군 머리 · 홈 요약 국내 주식 · 코치 리포트 국내 주식 거래 미러(7d — 거래일 회전율 · 처분효과 · 40거래일 추격 · 복권형 비중 · 계획 지킴 · 태그 손익 · 연승 · 시간대 · 청산별 태그) · 리스크 예산 보유 전체 흔들림(7e — 코인 + 국내 합산 변동성 범위) — `FE-REQ-041` | `/api/app/market/kr/{session,overview,search,:code,:code/chart}` · WS `assetType: kr_stock` 체결 중계 · 관심 종목 `kr_stock` · 거래 `assetType` · 요약 이름 · 판단 자산군 · 이력 · 성적표 `kr_stock.` 접두 — `BFF-REQ-040` | `/api/market/kr/*`(소유자 전용 · 정렬/기간 · 당일 OHLC) · SSE 체결 · 관심 종목 DTO `kr_stock` · 거래 입력 `kr_stock` · 저장 시세 보유 평가 · `assets?codes=` · 코치 판단 `kr_stock.long_term.*`(장기만 · 일봉 120 · 거래일 채점 · 소유자 전용) · 리스크 예산 · 사이즈 · 계획 연결 국내 주식 — `SRV-REQ-040` | `KrStockMaster` · `KrStockQuote`(OHLC) · `ExternalApiToken` · `MarketHoliday` · `PriceHistory(kr_stock 1d · 5m)` · 워커 마스터 · 일봉 · 1분 현재가 · WS 41 슬롯 · 5분봉 · 시세 회차 뒤 국내 주식 보유 평가 · 유니버스 보유 → 관심 → 시총 · 지표(m5 · h1 · d1) 국내 주식 유니버스 · 판단 스냅샷 `kr_stock.` 접두(마이그레이션 없음) — `DB-REQ-033` | 슬라이스 0~3 · 3b · 4 · 5 완료(2026-10-08). 앱 키는 모의투자용(확인). 로고 logo.dev(서버 판정). 코치는 장기만 · 표본 20 전엔 막혀 있다(첫 채점 재시작 + 30일). 전망 배치(5)는 국내 주식 변동 범위를 만들고 채점한다. 서버는 국내 전망 · 일봉 · σ 를 읽는다(5b) — 사이즈 · 리스크 예산에 국내 σ. **국내 카드 화면은 보류**: 실력이 우연과 구분 안 됨(p≈0.26). 남은 것: 정확도(5c `FC-REQ-020`) → 화면(5d) · 나머지 기능 국내 파라미터(7) · 시간외(6, 후순위). 주문 · 계좌 경로 0건 |

## 주요 데이터 모델

- 사용자/인증: `User`
- 목표 저축: `Goal`, `SavingTransaction`
- 미션/게이미피케이션: `DailyMission`, `UserMissionProgress`, `UserAchievement`, `PointTransaction`
- 투자/시장: `InvestmentWatchlist`, `MarketAsset`, `PriceHistory`, `TechnicalIndicator`
- 포트폴리오: `PortfolioTransaction`, `PortfolioHolding`
- 뉴스/북마크: `NewsArticle`, `NewsBookmark`
- 인텔리전스/알림: `MarketSentiment`, `WhaleTransaction`, `SentimentAlert`, `SmartMoneyAlert`, `InvestmentNotification`
- AI/인사이트/코치: `UserInvestmentProfile`, `InvestmentInsight`, `ExecutionLog`

## 주요 백그라운드 작업

- 서버: market sync, market price updater, price history, technical indicator, investment insight, notification cleanup, news crawler
- BFF: Upbit WebSocket price updater, client WebSocket subscription broadcasting

## 확인 필요 Gap

- Shell 인증 화면과 실제 auth API 연결 범위
- 목표 추가 form submit이 `POST /api/goals`까지 연결되는지
- Goals 앱 API base URL이 현재 BFF/서버 포트와 일치하는지
- 투자 chart period query의 `miniute` 값이 서버 계약과 맞는지
- 포트폴리오/뉴스/미션/AI 코치/외부 주문 전 체크/행동 코치/익절 플랜/신호 성과의 실제 프론트 노출 계획
- BFF worker와 서버 worker의 가격 업데이트 책임 분리
- `UserInvestmentProfile` DTO에는 `defaultMode`, `notificationLevel`을 받지만 현재 Prisma model에는 영속 필드가 없어 응답에서 `unsupportedPersistedFields`로 관리됨


## 제품 방향 재정의 (2026-09-08)

> 상태: **계획 확정 · 구현 미착수.** 이 절의 판정은 결정 사항이며 코드 반영은 FEATURE-000부터 순차 진행한다.

### 무엇이 바뀌었나

기존 SALT는 "저축 게이미피케이션 + 투자 코치"였고, 인벤토리 24개 기능 중 화면이 붙은 것은 4개뿐이었다(나머지 15개가 `Backend Only`). 사용자 결정에 따라 **본인 + 초대된 지인 최대 10명을 위한 비공개 개인 투자코치**로 재정의한다.

- 자금은 SALT에 들어오지 않는다. 매매는 업비트/증권사에서 직접 하고 SALT는 **조회 전용** 연동만 한다.
- 자산군을 **크립토 + 국내주식 + 미국주식** 3종으로 확장한다(`AssetType` 확장).
- AI 추천(매수·매도 타이밍)은 **유지**하되, 모든 추천 카드에 **근거 · 과거 적중률 · 틀렸던 사례** 3종이 없으면 렌더하지 않는다. **v2(11-10):** 저장 추천 카드는 그대로. 종목 판단은 늘 보인다 — 3종은 늘 다 있어야 한다, 비면 막지 않고 과거 검산으로 채운다(라벨) · 부족한 것은 꼬리표 `caveats[]` (`ADR-010` v2)
- 게이미피케이션(미션/포인트/업적/랭킹/게임)·소셜·뉴스·시장 인텔리전스 알림 3종은 **제거**한다.
- 화면 24개 → **탭 5개**(홈/코치/청구서/세금/포지션).
- **서약 카드 / 쿨다운 타이머는 범위에서 제외**한다(사용자 결정). 앱이 사용자 행동을 통제·차단하는 메커니즘 전체를 뺀다.

### 판정 요약

| 판정 | 개수 | 대표 항목 |
|---|---|---|
| 유지 | 10 | AI 코치, trade-preflight, behavior-coach, profit-plan, signal-performance, 포트폴리오 원장, 가격 원장, 실시간 가격, 차트, `packages/ui` |
| 제거 | 8 | 미션/포인트/업적, 관심종목 CRUD, 시장 인텔리전스(센티먼트·고래·스마트머니), 뉴스, 피드, MFE 계좌선택 이벤트, 레거시 `AIAnalysis*` |
| 통합·축소 | 6 | Shell/Home → ① 홈, 인증 → 초대 코드, 다목표 저축 → 단일 적립 목표, 시장 목록 → `isTracked` 10종, 인사이트 랭킹, 알림 → 2종, 대시보드 |
| 신규 | 5 | FEATURE-001~005 |

목표 수치: 기능 인벤토리 24 → **12 이하**, Prisma model 34 → **16**, worker 7 → **4**, MFE 3앱 → **2앱**.

### 신규 기능

| # | 기능 | 한 줄 |
|---|---|---|
| ~~FEATURE-001~~ | ~~개입 청구서 (My Alpha)~~ | **폐기 2026-09-21 (`ADR-002`).** 문서 삭제 |
| ~~FEATURE-002~~ | ~~연말 세금 마감 콕핏~~ | **폐기 2026-09-21 (`ADR-002`).** 문서 삭제 |
| FEATURE-003 | 밸류에이션 밴드 적립 | "이번 주 얼마 넣을지" 단일 숫자. BTC는 MVRV Z, 미국 지수는 CAPE 백분위로 배수 0~3x. 김프를 매수 비용으로 환산 |
| FEATURE-004 | AI 코치 추천 화면 | 이미 서버에만 있던 `ai-coach`/`signal-performance`/`profit-plan`/`trade-preflight`/`behavior-coach`를 화면으로. 3종 세트 렌더 게이트(v2 11-10: 저장 추천만 — 종목 판단은 늘 보이고 꼬리표, `FEATURE-017` v2) |
| FEATURE-005 | ~~홈 브리핑 & 5탭 IA~~ | **결번.** 5탭 IA는 2026-09-09 결정(탭 축소·대화 중심)으로 FEATURE-006이 대체한다. 홈 5블록 요구사항만 FEATURE-006으로 흡수 |
| FEATURE-006 | 코치 대화 & 3탭 IA | 대화가 제품의 핵심. 3탭(홈/코치/자산) + PC 전용 `MovableGrid`. 홈 **3블록**(2026-09-21 개정) · 자산 탭 = 포지션 / 시장 / 관심 종목 |
| ~~FEATURE-007~~ | ~~모바일 앱 (React Native)~~ | **폐기 2026-11-20 `ADR-012`** — FEATURE-019 휴대폰 PWA `/m` zone 이 대체 |
| FEATURE-019 | 휴대폰 PWA (`/m/*` 전용 zone) | 매니페스트 · 서비스 워커 · 데스크톱 → `/m` 이동 · 오프라인 마지막 화면 · 웹 푸시(설치 앱) |
| FEATURE-008 | AI 전망 · 인텔리전스 | 확률 · 구간 전망 + 채점 · 기준 대비 · 빗나간 사례(`ADR-003`). Python 예측 서비스(`ADR-004`). 변동 범위 · 해설 SSE · 주요 사건 구현됨(2026-09-24) |
| FEATURE-009 | 1인 펀드매니저 코치 | **2026-09-24 신설.** IPS · 리스크 예산 · 사이즈 계산 · 계획 기록 · 준수율 · 처분효과 · 벤치마크 · 실수 비용 · 월간 복기. 수동 입력 전제, 통제 · 차단 없음, 추가 입력 2개 이하 · 새 화면 0 |
| FEATURE-010 | 판정 AI v2 | **2026-09-29 신설.** 불변 원장 · 규칙 항목 IC · 국면 · σ 익절 계획 · 성적표 화면(슬라이스 0~3 구현) · 메타 모델 · 보정(슬라이스 4 — **두 사전등록 모두 채택 안 함, 확률 미표시**) · 확률 없는 목표 비중 안내(슬라이스 5 — 사전등록 `target-weight@1` 기록 고지) · 알트 몫 채택 없음 · core 모델 포트폴리오 라이브 원장(`target-weight@2`, 2026-10-05~) · `/investments` 는 요약 띠, 본문은 `/coach/report` · 운영(슬라이스 7, 2026-10-07 — 재료 신선도 게이트 `stale_inputs` · 해설 LLM 하루 상한 → 템플릿 · 운영 점검 `ops_check`). 모든 단계 결과 전 사전등록. 트레이딩 · 계좌 연동 없음 |

## 요구사항 지도 반영 (2026-09-10)

`current-feature-map.md`의 '기능 인벤토리'는 여전히 **2026-05-25 코드 상태**다. 그 위에 아래 결정과 요구사항이 얹혀 있고, **아직 코드에 반영되지 않았다.**

### 아키텍처 전환 (구현 전)

| 서피스 | 현재 | 전환 목표 | 근거 |
|---|---|---|---|
| 웹 | `@module-federation/nextjs-mf` 3앱(shell/goals/investments), Pages Router | **Multi-Zones — zone = 도메인**(`apps/web` 셸 + 도메인 zone 4 — 투자 zone 이 투자 화면 서비스(`FE-REQ-053`) · 저축 · 가계부 · 팁 골격, `web-tax` 삭제 2026-11-02 `ADR-005` · `FE-REQ-052`) · App Router **스트리밍 SSR** · **FSD** | `ADR-001` · `FE-REQ-007`~`009` |
| 모바일 | 없음 | ~~`apps/mobile` 신설 (React Native)~~ **휴대폰 PWA zone `apps/web-mobile`(`/m/*`)** | `ADR-012` · `FE-REQ-071`~`073` |
| BFF | 레이어 경계 혼재 | 레이어드 + **SSE 스트리밍** | `BFF-REQ-006` |
| 서버 | `src/modules/*` | **DDD 컨텍스트 우선** `{context}/{domain,application,infrastructure,presentation}` | `SRV-REQ-006` |
| 서버 정리 | 삭제 대상 잔존 | 삭제 5건 · 동면 4건 · `410 Gone`(동면 410 완료 2026-10-27) | `SRV-REQ-007` |

**`@module-federation/nextjs-mf`를 버린 이유**: App Router 미지원 + Next.js 지원 종료. 대체 선정 근거와 4안 비교는 `requirements/decisions/ADR-001-microfrontend-replacement.md`.

### 신규 컨텍스트 / 슬라이스

프론트 FSD 슬라이스 이름과 서버 DDD 컨텍스트 이름은 **동일**하다.

`auth` · `ledger` · `portfolio` · `market` · `coach` · `invoice` · `tax` · `plan` · `indicator` · `fx` · `goal` · `news` · `notification` · ~~`device`(F007)~~ (2026-11-20 `ADR-012` 폐기)

### 신규 DB 모델 (F007)

| 모델 | 용도 | 비고 |
|---|---|---|
| `Device` | 푸시 토큰·플랫폼·앱/런타임 버전 | **평문 토큰 컬럼 0건** (해시 + 암호문) |
| `NotificationDelivery` | 발송 기록 | `(userId, dedupeKey)` unique가 **D-30 중복 발송을 막는 유일한 장치** |
| `NotificationPreference` | 알림 타입별 on/off | 끄더라도 세금 D-1은 발송 |
| `AppVersionGate` | 최소 지원 버전 | 플랫폼당 1행 |

### 요구사항 문서 현황

**145개 작성 완료 · 구현 0건.** 전체 지도는 `requirements/specs/in-progress/salt-requirements-master-index.md`.

| 영역 | 개수 | 위치 |
|---|---|---|
| `DB` 001~028 | 28 | `salt-server/requirements/specs/to-do/` |
| `SRV` 006~035 | 30 | `salt-server/requirements/specs/to-do/` |
| `BFF` 006~034 | 29 | `bff/requirements/specs/to-do/` |
| `FE` 007~033 | 27 | `salt-microFe/requirements/specs/to-do/` |
| ~~`RN` 001~031~~ | 0 | 삭제 2026-11-20 `ADR-012` |

기능마다 영역별 4종(형태/기능/인터페이스/성능)을 채웠다. F007만 웹 화면이 없어 FE 사분면이 결번이다.

### 하드 마감 — **F002 폐기로 소멸 (2026-09-21, `ADR-002`). 기록으로 둔다**

| 날짜 | 내용 | 막히면 |
|---|---|---|
| 2026-12-29 | 미국주식 연내 결제 마감 (D-111 기준 2026-09-09) | 250만원 공제 한 해분 소멸 |
| 2026-12-30 | 국내주식 결제 마감 | 대주주 판정 |
| 2026-12-31 | 크립토 과세연도 종료 | — |
| 2027-01-01 00:10 KST | 연말 가격 스냅샷 (**immutable**) | 취득가액 산정 불가 |

~~F007(모바일 푸시)은 F002 세금 D-Day 알림의 전달 경로다.~~ F002 폐기로 이 의존도 사라졌다.

### 관련 문서

- 글로벌 계획: `requirements/specs/in-progress/salt-solo-rebuild-global-plan.md`
- 기획서: `pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md` ~ `FEATURE-019-mobile-pwa-install-login.md` (**FEATURE-005는 결번** · ~~`FEATURE-007-mobile-app.md`~~ 삭제 2026-11-20 `ADR-012`)
- 요구사항 지도: `requirements/specs/in-progress/salt-requirements-master-index.md`
- 아키텍처 결정: `requirements/decisions/ADR-001-microfrontend-replacement.md` · `ADR-002-drop-ledger-invoice-tax.md`
- 스토리보드 갭 감사와 결정: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
- 스토리보드(인터랙티브 HTML): `pm/storyboard/SALT-Storyboard(20260908-1557).html`

## 돈 관리 앱 재정의 (2026-10-30)

사용자 결정: SALT 는 투자 앱이 아니라 돈 관리 앱이다 — 셸(홈) + 투자 · 저축 · 가계부 · 금융 팁. 투자는 기획된 범위에서 **동결**한다(완료 · 남은 것 · 버린 것은 아래 기획서 HTML 의 "투자 — 동결 범위"). 웹은 도메인마다 zone, 서버는 MSA + Spring Boot · Kotlin 단계 이전 — 전부 **설계안**이고 ADR · 영역 REQ 전이다.

| 기능 | 상태 | 프론트 | BFF | 서버 | 데이터/Worker | 메모 |
|---|---|---|---|---|---|---|
| 저축 목표 고도화 (FEATURE-012) | Planned | `entities/goal` · `features/add-goal` 만 있음 | 기존 goals 프록시 | `src/modules/goals` (구식 4파일) | `Goal` · `SavingTransaction` | 템플릿 · 계산기 · 도달 구간 · 목표 저울 · 재미(모이는 장면 · 실물 환산) |
| 가계부 (FEATURE-013) | Partially Implemented(2026-11-05 — ~~Planned~~ 정정: S1a~S1h) | zone `web-household` — `/household` · `/new` · `/budget` · `/month/[ym]` · `/templates` · `/challenges` · `/story/[period]` · `/revolving` · `/people` | `/api/app/household/*` 48 경로(`BFF-REQ-048`) | Kotlin `household` 서비스(`SRV-REQ-046`) | `household` 스키마 V1~V8 · 반복 예정 워커(매시 · ShedLock) | 도메인 이름 `household` (ADR-002 `ledger` 와 다름). 남은 것 공제(S2 content 뒤) · 영수증 인식(Could) |
| 금융 팁 (FEATURE-014) | ~~Planned~~ Partially Implemented(2026-11-06 정정 — S2a~S2d 2026-11-05) | zone `web-tips` `/tips` · `/tips/[slug]` · `/tips/cards` · 저축 · 가계부 때맞춘 팁 칸 | `/api/app/tips*` | Kotlin `content` | `content` 스키마 · 유효기한 워커 | 공개 플래그 꺼짐(법무 확인 전) · 내 숫자 · 퀴즈 · 줄 diff |
| 셸 · 홈 · 온보딩 · 내 데이터 (FEATURE-015) | Partially Implemented(2026-11-06 — S2c 알림 설정 · S3a 온보딩 · 홈 배치) | 홈 = `entities/home` 도메인 요약 카드 · `/onboarding` 도메인 선택(`choose-domains`) · `/settings` 홈 카드 순서 · 숨김 · 알림 설정 | `/api/app/home` · `/home/layout` · `/api/app/onboarding*` · `/api/app/me/notifications` | Kotlin `identity`(셸 설정) · `notification` | `identity.user_domain_pref` · `notification.notification_pref` | ~~옛 투자 3스텝~~ 은퇴(2026-11-06). 내보내기 · 삭제 · JWKS 는 S3b · S3c |
| 오늘 왜 움직였나 (FEATURE-016) | Planned(2026-11-06) | 없음 — 계획: 국내 · 코인 상세 카드 · 시장 상태 띠 · 상태 칩 · 국내 오늘 소식 · 장중 수급 | 없음 — 계획 `BFF-REQ-051` | 없음 — 계획 market `SRV-REQ-051` · coach `SRV-REQ-052` | 계획 `DB-REQ-041` · β `FC-REQ-027` | 투자 동결 위 사용자 요청 · `ADR-009`. 지금 있는 것: 국내 종목 상태 · 경보 칩(`krStatusBadges`) · 일별 투자자 수급 |
| 로그인 없이 시세 보기 (FEATURE-018) | Implemented(2026-11-10) | 투자 zone 비로그인 열림(`isGuestReadablePath`) · `SignInGlass` · `SignInRequired` · ★ 자물쇠 · 머리 "로그인" · 로그인 `?next=` — `FE-REQ-070` | 게스트 쿠키(`salt_gt`) → `Authorization` · `POST /api/auth/guest` 통과 · 검색 `isTracked` null · 국내 실시간 사람/게스트 상한 — `BFF-REQ-055` | `POST /api/auth/guest` · `marketReaderMiddleware`(시장 경로) · 국내 소유자 판정 걷음(전망만 소유자) — `SRV-REQ-056` | 상태 0(토큰) | `ADR-011` — `FEATURE-011` §정책(비회원 국내 0건) 뒤집음. 출시(상업)로 바뀌면 먼저 되돌린다 |
| AI 코치 — 잘 사고 잘 팔기 (FEATURE-017) | Partial(2026-11-10 — 결함 여섯 고침, 기능 단계 1~4 계획) | 지금: 판단 블록 · AI 해설(~~판단이 열려야~~ v2: 늘 — 4단 대체) · `CoachStaleNote`(마지막 판단) · 호가 받는 중 · 최근 소식 — 계획: 관망 판단 · 해설 4단 · 시나리오 카드(변동 범위 자리) · 사기/팔기 점검 · 측정 태그 `FE-REQ-064` | 지금 `ai-coach/detail`(`staleSince`) — 계획 `/api/app/ai-coach/{explanation,scenario,check}` `BFF-REQ-052` | 지금 coach 규칙 엔진 · 해설 · 호가 viewer 우선 + 받아 둔 값 · 대시보드 15초 · 국내 표 = 유니버스 · 소식 recent — 계획 `SRV-REQ-053` | 지금 거시 일정 반응 전 코인 — 계획 해설 스냅샷 · 단타 확률 · 기저율 · 사건 종류 `DB-REQ-043` · `FC-REQ-028` | 투자 동결 위 사용자 요청 · `ADR-010` 채택 · `ADR-009` 개정. 시나리오 카드는 소유자 전용(`ADR-003`). **v2(11-10):** 판단 · 해설은 늘 보인다(꼬리표 · 라벨 등급 참고/검증됨/주의) · 주인공 = 사기/팔기 전 점검 + 맨 위 쉬운 한 줄 · 국내 = 코인과 같은 기능(국내 단타 개방 · 채점) (`FEATURE-017` v2) |

### 관련 문서 (2026-10-30)

- 기획서(읽기용 HTML, 리서치 출처 포함): `pm/docs/2026-10-30-money-domains-spec.html`
- 기획서(MD): `pm/requirements/specs/in-progress/FEATURE-012`~`015-*.md`
- 프론트 도메인 zone 설계: `salt-microFe/docs/architecture/2026-10-30-domain-zones.html`
- 서버 MSA · Kotlin 이전 설계: `salt-server/docs/2026-10-30-msa-kotlin-migration.html`
- 예측 · 온톨로지 설계: `salt-forecast/docs/2026-10-30-ontology-agent.html`

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-11-10 | v2 대체 표시 — 제품 방향 3종 줄 · FEATURE-004 행 · FEATURE-017 행 (`FEATURE-017` v2 · `ADR-010` v2) |
