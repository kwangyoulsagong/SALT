---
id: SRV-REQ-007
area: srv
kind: ARCH
title: "플랫폼 > 서버 정리 구조 정의 — 삭제 5건 · 동면 4건"
priority: high
labels: [스키마 정의, 플랫폼, cleanup, deletion, dormant, 410-gone, migration]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-scope-reset.md (A절 FR-1~5, B절 FR-10~14)
---

## Summary

화면 밖 죽은 코드만 삭제하고, 화면이 없는 백엔드는 지우지 않고 동면시키는 서버 정리 규칙을 정의한다. 동면은 route만 끄고 코드와 모델은 남긴다.

되살리는 비용이 커밋 하나여야 한다. 문제는 기능 과잉이 아니라 참조가 0인 죽은 코드와, 쓰지 않는데 켜져 있는 route라서 앞의 것은 삭제하고 뒤의 것은 동면한다. 지키는 것은 `ai-coach` 점수 엔진 + Gemini explainer · `signal-performance` · `profit-plan` · `trade-preflight` · `behavior-coach`(제품의 핵심 엔진)와 원장 3종이다.

## Data Definition

### 삭제 — 참조 0건을 확인한 것만

| ID | 삭제 대상 | 근거 | 우선순위 |
|---|---|---|---|
| FR-1 | Prisma 모델 `AIAnalysisSession` · `AIAnalysis`, enum `AnalysisStatus` · `PredictionType` | 서버 코드 참조 0건 | Must |
| FR-2 | `src/workers/market-price-updater.worker.ts` 는 삭제하지 않고 "중복 없음 확인"으로 닫는다 | 서버 `market-price-update` 잡은 `market_assets`, BFF `price-updater.worker` 는 `investment_watchlist` · `portfolio_holdings` 를 쓴다. 같은 행을 두 번 쓰는 경로가 없다. 잡을 지우면 코치 판정 가격이 멈춘다 | Must |
| FR-3 | 커밋된 빌드 산출물 24개 파일(`src/**/*.js`, `*.d.ts`, `*.js.map`)과 `.gitignore` 반영 | 소스 트리에 컴파일 결과가 추적되면 `.ts`와 공존해 어느 것이 진실인지 모호하다 | Must |
| FR-4 | `packages/message-event-bus`의 `ACCOUNT_SELECTED` | 이미 코드에 없다. 확인만 하고 닫는다 | Must |
| FR-5 | 기획 문서에서 랭킹 · 이달의 저축왕 · 소셜 저축 · 저축 게임 내리기. `README.md`를 v1/v2 2섹션으로 개편(삭제 아님) | 코드에 없고 사용자 ≤10명이면 성립하지 않는다 | Should |

- 삭제 근거 명령 4개
  - `grep -rl "AIAnalysis" salt-server/src --include="*.ts"` → 0 files
  - `grep -rn "AnalysisStatus\|PredictionType" salt-server/src bff/src --include="*.ts"` → 0
  - `git ls-files 'salt-server/src/**/*.js' 'salt-server/src/**/*.d.ts' 'salt-server/src/**/*.js.map' | wc -l` → 24(정리 전)
  - `grep -rn "ACCOUNT_SELECTED" salt-microFe/apps salt-microFe/packages --include="*.ts" --include="*.tsx"` → 0
- FR-1 은 코드가 먼저, 스키마가 나중이다. Prisma 모델 삭제는 `DB-REQ-003` M4 가 한다. 이 REQ 는 `User`의 관계 필드(`analysisSessions` · `aiAnalyses`) 제거와 grep 재확인까지만 하고, 순서를 뒤집으면 빌드가 깨진다.
- FR-1 마이그레이션은 `20261030160000_drop_legacy_ai_analysis`(테이블 2 · enum 2, 행 0, 뷰 0)다.
- FR-2 확인은 서버 시세 잡(`market_assets`)과 BFF 워커(`investment_watchlist` · `portfolio_holdings`)가 쓰는 테이블이 겹치지 않는 것이다.

### 동면 — 지우지 않고 끈다

| ID | 동면 대상 | 끄는 것 | 남기는 것 | 우선순위 |
|---|---|---|---|---|
| FR-10 | 미션/포인트/업적 | `app.use("/api/missions")` 등록 해제 + `modules/user`의 points·achievements 핸들러 route 해제 + BFF proxy 제거 | `modules/mission/**` 코드 전부 · Prisma `DailyMission`·`UserMissionProgress`·`UserAchievement`·`PointTransaction` · `User.totalPoints`·`User.userLevel` | Must |
| FR-11 | 알림 파이프라인 축소 | `SentimentAlert`/`SmartMoneyAlert` 생성 worker 중단. `InvestmentNotification.type` 은 `signal_update` 1종으로 제한(`ADR-002`, `SRV-REQ-008` FR-20, `notification` 컨텍스트) | `MarketSentiment`·`WhaleTransaction` 모델과 프리뷰 조회 경로(심리 온도계 · 스마트 머니 게이지가 계속 읽는다) | Must |
| FR-12 | 인사이트 랭킹 · 피드 | `insight-ranking.controller` route 해제 · `app.use("/api/feed")` 해제 · BFF `app-feed.service` route 제거 | 코드 · 모델 전부 | Should |
| FR-13 | 대시보드 | `app.use("/api/dashboard")` 해제. 홈 aggregation은 BFF `homeBlocks`가 담당한다 | `modules/dashboard/**` 코드 | Should |
| FR-14 | 동면 route 응답 | 404가 아니라 410 Gone + 1회 로그로 1주 유지해 프론트 잔여 호출을 탐지한다 | — | Should |
| FR-15 | 남은 모듈 이관 | `SRV-REQ-006` FR-33 이 넘긴 살아 있는 `modules/goals` · `modules/investment-insight` · `modules/user`(`app.ts` 마운트)를 컨텍스트로 옮기거나 동면한다. 동면 대상 `dashboard` · `feed` · `mission` 은 FR-10~13 | — | Should |

- 동면이 삭제가 아니라는 증거는 셋이다. Prisma 모델이 `\dt`에 남아 있고, 코드 파일이 `src/`에 남아 있고, 되살리기 테스트를 1회 수행한다(동면 route 하나를 재등록해 200이 나오는 것을 확인하고 되돌린다).
- 동면 컨트롤러 셋(`dashboard` · `feed` · `insight-ranking`)은 라우터가 `this` 를 쓰는 메서드를 묶지 않고 넘겨(`router.get("/", controller.getDashboard)`) 되살리면 500 이다. 되살리는 PR 에서 화살표 함수로 고친다. `mission` · `user` 컨트롤러는 화살표 함수라 되살리면 바로 동작한다.
- 410 을 1주 유지한 뒤 기본은 404 지만, 되살릴 가능성이 있는 경로는 410 을 유지할 수도 있다.
- 기존 `InvestmentNotification` row 의 다른 타입은 읽기를 허용하고 생성만 막는다.

### 유지 — 손대지 않는 것

| 대상 | 근거 |
|---|---|
| `ai-coach` 점수 엔진 + Gemini explainer · `signal-performance` · `profit-plan` · `trade-preflight` · `behavior-coach` | 제품의 핵심 엔진. F004가 화면으로 만든다 |
| `market` 컨텍스트의 시장 정보 조회(옛 `modules/market-intelligence`) | 프리뷰 화면이 사용 중. 알림 생성만 중단 |
| `market` 컨텍스트의 관심 종목(옛 `modules/investment`) | 관심 종목 탭이 사용 |
| `news` 컨텍스트(옛 `modules/news`) | 뉴스 프리뷰 실데이터 연결이 사용 |
| `portfolio` 컨텍스트 · 기술 지표 | 신규 기능 전부의 입력 |
| `PortfolioTransaction` · `PortfolioHolding` · `PriceHistory` | 모든 신규 기능의 원장. row 수 보존이 수용 기준 |
| worker: `market.worker.ts` 한 개의 잡들(시세 · 가격 이력 · 기술 지표) · `investment-insight` · `news-crawler` · `notification-cleanup` | 전부 유지. `news-crawler`는 뉴스 실데이터가 필요하므로, `notification-cleanup`은 알림 1종에도 필요하므로 |

### 비기능 요구

| 구분 | 요구 |
|---|---|
| 되돌리기 | 브랜치 + FR 단위 커밋. FR-1 실행 전 `pg_dump -Fc` 스냅샷 + 복원 테스트 1회 |
| 데이터 안전 | 원장 3종 row 수가 전후 동일 |
| 성능 | 정리 후 `npm run build` 시간과 기동 worker 수를 측정해 기록한다. 지우는 워커가 없다(FR-2) |
| 관측성 | 410 응답 1회 로그. 1주 후 잔여 호출 0건 확인 |
| 순서 | 프론트 → BFF → 서버 → Prisma. 역순이면 빌드가 계속 깨진다 |

### 확인 기준

| 항목 | 확인 |
|---|---|
| FR-1 | `grep -rn "AIAnalysis\|AnalysisStatus\|PredictionType" salt-server/src bff/src --include="*.ts"` = 0 · `User`에 `analysisSessions` · `aiAnalyses` 관계 필드가 없다 |
| FR-2 | `workers/` · `app.ts` 의 기동 로그 worker 목록 — 서버 잡과 BFF 워커의 쓰는 테이블이 겹치지 않는다 |
| FR-3 | `git ls-files 'salt-server/src/**/*.js' 'salt-server/src/**/*.d.ts' 'salt-server/src/**/*.js.map'` = 0 · `.gitignore`에 빌드 산출물 패턴 |
| FR-4 | `grep -rn "ACCOUNT_SELECTED" salt-microFe` = 0(확인만) |
| FR-5 | `README.md` 가 v1/v2 2섹션 구조이고 랭킹 · 저축왕 · 소셜 · 게임이 v2 로 내려가 있다 |
| FR-10~13 | `app.ts` 에 `/api/missions` · `/api/feed` · `/api/dashboard` 등록이 없다 · 동면 모듈 코드(`modules/mission` · `modules/feed` · `modules/dashboard`)가 `src/` 에 있다 · Prisma 미션/포인트/업적/센티먼트/고래 모델 8종이 `\dt`에 있다 · `User.totalPoints` · `User.userLevel` 컬럼이 있다 |
| FR-11 | `SentimentAlert`/`SmartMoneyAlert` 생성 코드가 실행되지 않는다 · `MarketSentiment`/`WhaleTransaction` 조회 경로가 동작한다 · `InvestmentNotification.type` 생성 값이 `signal_update` 1종 |
| FR-14 | 동면 경로 요청이 410 Gone 을 반환하고 1회 로그를 남긴다 · 410 핸들러 1주 로그에 잔여 호출 0건 |
| 되살리기 | route 재등록 → 200 → 되돌림 1회 통과 |
| 원장 | 원장 3종 row 수가 전후 동일 |
| 빌드 | `npm run build` 통과 · 빌드 시간 · 기동 worker 수 기록 |

### 선후 관계

- 선행: 프론트 · BFF에서 해당 경로 호출 제거(`FE-REQ-013`, `BFF-REQ-009` 계열).
- 후속: `DB-REQ-003` M4(모델 drop) — 이 REQ가 먼저 배포되어야 안전하다.
- 무관: `SRV-REQ-006`(DDD 전환)과 병렬 가능. 동면 모듈은 DDD로 옮기지 않는다(`SRV-REQ-006` FR-34).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경: 처음 판단은 "다 만들어놓고 안 쓰니 절반을 지우자"였으나 사용자가 되돌렸다 — "사실 지금 있는 거 다 필요해 보이긴 해". 코드를 읽어 보니 `/investments`는 실시간 가격 · 5분봉 · 심리 온도계 · 스마트 머니가 동작하고 변동률 blink 2초 같은 디테일까지 들어가 있고, `ai-coach` 점수 엔진 + Gemini explainer 등은 화면만 없는 핵심 엔진이었다.
  - 이전 값: FR-2 는 원래 `market-price-updater.worker.ts` 삭제(BFF `price-updater.worker`와 이중 갱신 가정, `app.ts`에서 `marketPriceUpdater.start()` 제거)였으나 2026-10-30 "삭제하지 않음 · 중복 없음 확인"으로 정정됐다. 비기능 "worker 1개 감소로 DB 커넥션 상시 사용량이 줄어야 한다"도 같은 이유로 없어졌다. FR-11 알림 타입은 원래 "세금 D-Day + 지표/추천 갱신 2종"이었다.
  - 2026-10-29 전수 조사 때 정리한 현재와 다른 서술: FR-2 대상 파일은 이미 없고 같은 일이 `workers/market.worker.ts` 의 `market-price-update` 잡으로 매분 돈다 · FR-3 추적 빌드 산출물 24개 → 닫힘(`git ls-files 'salt-server/src/**/*.js'` 0건 · `.gitignore` `dist`) · 유지 목록의 `modules/market-intelligence` · `investment` · `news` · `portfolio` · `technical-indicator` 와 워커 `market-sync` · `price-history` · `technical-indicator` 는 지금 `market` · `news` · `portfolio` 컨텍스트와 `market.worker.ts` 하나로 바뀌었다 · 수용 기준 "`InvestmentNotification.type` 생성 값 2종" → 1종(`signal_update`), FR-11 2026-10-28 닫힘.
  - 2026-10-30 실측: 같은 시각 `market_assets` 최신 29초 · 관심 목록 · 보유 5시간 20분 — BFF 워커는 상시 프로세스가 아니다(그때 `dev:rest` · `dev:ws` 만 떠 있고 워커 없음). 상시인 것은 서버(launchd)뿐이라 단일 경로를 BFF 로 두면 전제가 깨진다. 서버 잡을 지우면 `market_assets` 를 쓰는 경로가 화면 조회 때의 보조 갱신(`refreshStalePrices`)만 남아 판정이 stale 로 막힌다. `ADR-006` 도 수집을 서버 `market-ingest` 에 둔다. 코치 판정 · 주문 전 체크 · 판정 원장 진입가가 `priceUpdatedAt` 으로 신선도를 본다.
  - 진행 상태: 2026-10-27 FR-10 · 12 · 13 · 14 구현(`chore/adr-002-remnants` `d344a50`, 루트 `F000-dormant-410`) · 410 핸들러는 `SRV-REQ-009` FR-7 · 8 과 같다 · FR-10 의 points · achievements 는 라우트 줄을 지우지 않고 라우터 앞에서 410 으로 가린다 · FR-12 는 `insight-ranking.controller` 의 `/top` 만 · 되살리기 1회(`/api/missions` 200) · 근거 `requirements/reports/checklists/SRV-REQ-007.md`. 수용 기준 체크 완료: 2026-10-30 `grep` 0 · `User` 관계 필드 없음 · 원장 3종 row 수 동일(FR-1 drop 전후).
  - 열린 질문: 410 을 1주 유지한 뒤 무엇으로 바꿀지 · `modules/dashboard` 삭제 여부(홈 aggregation 이 BFF 로 완전히 넘어간 뒤 판단, 지금은 동면).
  - FR-15 추가(2026-10-29): `SRV-REQ-006` FR-33 이 넘긴 남은 이관의 주인이 없었다.
  - 옛 서술 식별자: FR-2 는 `price-updater.worker.ts` 와 `app.ts` 의 `marketPriceUpdater` 참조 제거였다 · FR-3 의 산출물 예는 `src/config/database.js` · FR-4 는 `packages/message-event-bus` · 유지 목록은 `modules/portfolio` · `technical-indicator` · 동면 확인은 `\dt` 와 `git ls-files` 로 한다.
- **2026-12-02**: 코인 판단 입력 셋 짝(`fix/srv-req-067-069-coin-judgment-inputs`) — 이 REQ 머리의 `salt-server/src/workers/market.worker.ts` 에 작업 `crypto-sentiment-refresh` 등록(매시 :07 · 부팅 · 놓친 회차, `SRV-REQ-069`). 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F010-coin-judgment-inputs-slice.md`
- **2026-11-19**: 피드백 결함 고침 짝(`feat/web-perf-close`, 파일만 걸침) — 이 REQ 머리의 `coach/infrastructure/PrismaCoachInsightStore.ts` 에서 최신 추천 · 이력 · 점수 재료 조회가 피드백 행(`feedback:` 키 접두사)을 빼고(`EXCLUDE_FEEDBACK`) 접두사 없는 피드백 키를 거절한다. 주인 `DB-REQ-020` FR-1. 이 REQ 의 동작 변경 0. 루트 `WEB-perf-req-close-slice.md`
- **2026-11-17**: F008 슬라이스 24 2단계 확인 3회차 — 기존 현상 둘 고침(장중 · 재기동 뒤 504, DART 014 재시도)(`feat/f008-slice24-s2-earnings-window`) — 짝 — 시장 워커 부팅 실행이 cron 과 같은 락 · 하나씩(가격 먼저) · 가격 이력 보관 지우기 매시 :37(`DB-REQ-017` 같은 날)
- **2026-11-11**: `feat/f017-s1c-collection`: `market.worker` 에 5분봉 따라잡기(`2-59/5`) · 추적 목록 스냅샷(00:10 · 부팅 · 놓친 회차) · 깸 구독 둘(`SRV-REQ-057` FR-2 · 6 · 7). 정기 5분봉 요청 288 → 200
- **2026-11-10**: `market-price-update`(매분 · `market_assets` 의 유일한 정기 쓰기)의 쓰기를 한 문장으로 — 행마다 `updateMany` `Promise.all` 이 연결 풀을 잡아 장중 504(`DB-REQ-017` 4회차, `c602e97c`). 워커 · 주기 무변경
- **2026-10-30**: **FR-1 닫힘 · FR-2 정정**(`chore/f000-legacy-cleanup`, 루트 `F000-legacy-cleanup`). FR-1 = 마이그레이션 `20261030160000_drop_legacy_ai_analysis`(테이블 2 · enum 2, 행 0, 스냅샷 + 복원 테스트). FR-2 = 이중 갱신이 아니었다 — 서버 잡과 BFF 워커가 쓰는 테이블이 다르고 `market_assets` 의 유일한 정기 쓰기가 서버 잡이다. 지우면 코치 판정 가격 신선도 게이트가 막힌다 → 잡 유지, 수용 기준을 "중복 없음 확인"으로. 남은 것: FR-5 README · 1주 로그(11-03)
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-28**: **FR-11 닫힘**(루트 `F000-notification-kind-gate`, `3320883`). `modules/investment-notification` → `notification` 컨텍스트(FR-33 이관 하나). 생성 worker 중단은 이미 0건이었다. 동면 `feed.service` 는 `title`/`message` nullable 에 맞춰 타입만(`?? ""`) — 동작 무변경
- **2026-10-27**: **동면 FR-10 · 12 · 13 · 14 구현**, `to-do` → `in-progress`(`chore/adr-002-remnants` `d344a50`, 루트 `F000-dormant-410`). 410 핸들러는 `SRV-REQ-009` FR-7 · 8 과 같은 것이다. FR-10 의 points · achievements 는 라우트 줄을 지우지 않고 **라우터 앞에서 410 으로 가린다**(목록 한 곳에서 되살린다). FR-12 는 `insight-ranking.controller` 의 `/top` 만 — 같은 라우터의 `/insights` 등은 유지. 되살리기 1회(`/api/missions` 200). **남은 것**: 삭제 FR-1 · 2 · 5 · FR-11 알림 · 1주 로그(2026-11-03). 근거: `requirements/reports/checklists/SRV-REQ-007.md`
