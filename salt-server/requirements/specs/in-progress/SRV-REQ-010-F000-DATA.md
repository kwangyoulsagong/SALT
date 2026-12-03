---
id: SRV-REQ-010
feature: F000
area: srv
kind: DATA
title: "플랫폼 > F000 정리·편집 컨텍스트·워커·외부 연동 스키마 정의"
priority: high
labels: [스키마 정의, 플랫폼, ddd, infrastructure, worker, kis, dormant]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F000 의 데이터 계층 구성을 정의한다. 기존 모듈을 컨텍스트로 옮기고, 동면 모듈은 그대로 두고, 워커를 정리하고, 빌드 산출물을 제거한다.

컨텍스트 폴더 구조와 컨텍스트 사이 읽기 방식(ACL), 동면 route 의 410 처리, 남기는 워커와 끊는 호출, 추적되는 `.js` 산출물 제거를 한 곳에 모았다. KIS 시세 조회는 `SRV-REQ-040`(F011)이 정의한다.

## Data Definition

### 컨텍스트 구조

```
src/auth/
├── domain/          InviteCode · Session · InviteCodeStore · UserCountProbe · policy/{inviteAcceptance,onboardingProgress}
├── application/     AcceptInviteCode · Login · RefreshSession · GetOnboardingStatus · api/{SessionQuery,SessionView}
├── infrastructure/  PrismaInviteCodeStore · PrismaUserCountProbe · JwtIssuer · PasswordHasher
│                    HoldingPresenceAdapter(portfolio ACL — 옛 LedgerPresenceAdapter) · PlanPresenceAdapter(plan ACL)
└── presentation/    auth.routes · auth.controller · dto/

src/market/
├── domain/          Watchlist · MarketAsset VO · WatchlistStore · MarketAssetProjection · CandleProbe
├── application/     AddToWatchlist · RemoveFromWatchlist · ListWatchlist · GetMarketOverview · GetCandles
├── infrastructure/  PrismaWatchlistStore · PrismaMarketAssetProjection · UpbitCandleClient · HoldingProbeAdapter(portfolio ACL)
│                    KisQuoteClient(스켈레톤 — 보류 Q2)
└── presentation/    market.routes(기존 investment.routes 이관) · controller · dto/

src/news/            domain/application/infrastructure/presentation (기존 modules/news 이관)
src/notification/    domain(NotificationKind 1종 · policy/kindGate) · application · infrastructure · presentation
src/portfolio/       기존 modules/portfolio 이관 + summary Projection
```

| 항목 | 내용 |
|---|---|
| 컨텍스트 (FR-1) | 위 5개 컨텍스트를 만든다. 기존 `modules/{auth,investment,news,investment-notification,portfolio}`를 이관한다 |
| 도메인 import (FR-2) | `domain`이 `@prisma/client`·`express`·`axios`를 import하지 않는다 |
| 온보딩 판정 읽기 (FR-3) | `auth`가 `portfolio` · `plan`의 온보딩 완료 여부를 ACL 어댑터로 받는다. Prisma를 직접 읽지 않는다(`ledger` 컨텍스트는 `ADR-002` 로 생기지 않는다. 2단계는 "첫 보유 기록", 감사 문서 B12) |
| ACL 이름 (FR-4) | 컨텍스트 이름이 아니라 무엇을 가져오는지를 쓴다(`HoldingPresenceAdapter` · `HoldingProbeAdapter`) |
| HTTP 경로 (FR-5) | 이관 중 유지한다. `/api/investment/*`가 `market` 컨텍스트로 옮겨져도 경로는 같다 |
| 어댑터 노출 (FR-6) | `infrastructure/index.ts`가 Store 클래스를 export하지 않는다 |
| 보유 읽기 (FR-7) | `market` 이 추적 판정(`isHeld`)과 목표 수량 진행률의 보유를 `portfolio` 공개 API 경유 ACL(`HoldingProbeAdapter`)로 읽는다. `market`·`goals` 가 `PortfolioHolding` 을 Prisma 로 직접 읽지 않는다(D8 · 기본안 B5) |

### 동면 처리

| 항목 | 내용 |
|---|---|
| 이관 안 함 (FR-20) | `modules/mission` · `modules/feed` · `modules/dashboard` · `insight-ranking.controller`를 DDD로 옮기지 않는다. `src/modules/` 아래 그대로 둔다 |
| 등록 해제 (FR-21) | `app.ts`에서 그 route 등록을 제거한다. 파일은 삭제하지 않는다 |
| 410 핸들러 (FR-22) | 동면 경로에 410 Gone 핸들러를 등록한다. 경로 목록은 상수 한 곳(`shared/presentation/goneMiddleware.ts` 의 `DORMANT_PATHS`)으로 관리한다 |
| 로그 수집 (FR-23) | 410 로그를 1주간 수집한다. 잔여 호출이 있으면 프론트를 고친다 |
| 되살리기 (FR-24) | route 재등록 → 200 → 되돌림. 1회 수행하고 기록한다 |
| 알림 생성 (FR-25) | 센티먼트 · 고래 알림 생성 worker 호출을 끊는다. worker 파일은 남긴다 |
| 조회 유지 (FR-26) | `MarketSentiment`·`WhaleTransaction` 조회 경로는 유지한다(`market-intelligence`) |

### 워커 정리

| 워커 | 조치 | 근거 |
|---|---|---|
| `market-price-updater.worker` (서버) — 지금은 `market.worker.ts` 의 `market-price-update` 잡 | 유지 | 서버 잡은 `market_assets`, BFF 워커는 관심 목록 · 보유 가격을 써서 중복이 아니다(`SRV-REQ-007` FR-2) |
| `market-sync.worker` | 유지 | `limit=100` 유지이므로 필요 |
| `price-history.worker` | 유지 | F004 관찰 구간 · 적중률(감사 문서 D2 · B9)과 기간 변동률이 일봉을 쓴다 |
| `technical-indicator.worker` | 유지 | 코치가 지표를 쓴다 |
| `investment-insight.worker` | 유지 | 코치 생성 |
| `news-crawler.worker` | 유지 | 뉴스 실데이터 연결이 필요하다 |
| `notification-cleanup.worker` | 유지 | 알림 1종에도 필요 |
| 센티먼트 · 고래 알림 생성 | 호출 끊기 | 동면 |

| 항목 | 내용 |
|---|---|
| 서버 시세 잡 (FR-30) | `market-price-updater.worker`를 삭제하지 않는다. 서버 잡은 `market_assets` 의 유일한 정기 쓰기이고 BFF `price-updater.worker` 는 `market_assets` 를 쓰지 않는다 |
| 등록 위치 (FR-31) | 워커 등록을 `shared/infrastructure`의 스케줄러(`shared/infrastructure/scheduler.ts`)로 옮긴다. `app.ts`에 `new Worker().start()`를 늘리지 않는다 |
| 역할 (FR-32) | 워커는 스케줄과 락만 담당하고 `application` 유스케이스를 부른다 |
| 측정 (FR-33) | 정리 전/후 기동 워커 수와 상시 DB 커넥션 수를 측정해 기록한다. 지운 워커가 없어 정리 효과로 잴 대상은 없다 |
| 단일 경로 (FR-34) | `MarketAsset` 의 정기 갱신은 서버 잡 단일 경로다. BFF 워커는 `MarketAsset` 을 쓰지 않는다 |

### 빌드 산출물 제거

| 항목 | 내용 |
|---|---|
| 제거 (FR-40) | 커밋된 `src/**/*.js` · `*.d.ts` · `*.js.map` 24개 파일을 제거한다 |
| `.gitignore` (FR-41) | 패턴을 추가한다 |
| 확인 (FR-42) | `git ls-files 'salt-server/src/**/*.js'` = 0 |

### 확인 기준

| 항목 | 확인 |
|---|---|
| 컨텍스트 | 5개 컨텍스트가 4층 구조로 존재한다 · `grep -rn "@prisma/client\|express\|axios" src/{auth,market,news,notification,portfolio}/domain` = 0 |
| ACL | `auth`가 `portfolio`·`plan`을 ACL로 부른다 · `market`·`goals` 가 보유를 `HoldingProbeAdapter` 로만 읽는다(`grep -rn "portfolioHolding" src/market src/modules/goals` = 0) · ACL 이름에 컨텍스트 이름 0건 |
| 경로 | 기존 HTTP 경로가 그대로 동작한다(스냅샷 테스트) |
| KIS | `ledger/infrastructure/KisClient` 가 0건이고, KIS 관련 코드가 생겨도 주문 · 출금 메서드가 0건이다 |
| 동면 | 동면 모듈 4종의 코드 파일이 `src/modules/`에 남아 있다 · `app.ts`에 동면 route 등록 0건 · 동면 경로가 410 Gone 이고 1회 로그를 남긴다 · 되살리기 테스트 1회가 기록돼 있다 · 센티먼트 · 고래 알림 생성 호출 0건, worker 파일은 남아 있다 · `MarketSentiment`·`WhaleTransaction` 조회가 동작한다 |
| 워커 | 워커 등록이 `shared/infrastructure` 스케줄러 경유다 · 정리 전/후 워커 수와 상시 커넥션 수가 기록돼 있다 |
| 빌드 | `git ls-files 'salt-server/src/**/*.js' 'salt-server/src/**/*.d.ts' 'salt-server/src/**/*.js.map'` = 0 · `.gitignore`에 빌드 산출물 패턴 · `npm run build` 통과 |

### 선후 관계

- 선행: `SRV-REQ-006`(DDD) · `SRV-REQ-007`(정리 결정) · `SRV-REQ-008`(도메인).
- 정리 항목의 소유: 레거시 모델 · 동면 410 · `AssetType` 은 `SRV-REQ-007`(결정)과 이 REQ(실행)가 가진다. `FEATURE-000` 은 여기를 가리킨다(감사 문서 §4 `scope` 행 — 레거시 모델은 2026-10-30 drop).
- 규칙: `ddd-infrastructure.md` · `workers-external.md`.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 이전 값: FR-30 은 `market-price-updater.worker` 삭제와 `app.ts`의 `marketPriceUpdater.start()` 제거, FR-34 는 `MarketAsset` 갱신이 BFF worker 단일 경로, 워커 표의 `market-price-updater.worker` 조치는 "삭제"(BFF `price-updater.worker`와 이중 갱신 가정)였으나 2026-10-30 정정됐다. `price-history.worker` 유지 근거는 원래 "F001이 일봉을 쓴다"였다.
  - KIS 절 보류(2026-09-21 개정 — 열린 질문 Q2): FEATURE-000 FR-35 "`external/kis/` 조회 전용 클라이언트 스켈레톤, 실제 import는 FEATURE-001"에서 출발한 FR-10 · FR-11 · FR-12 · FR-13 · FR-14 · FR-15 · FR-16(`market/infrastructure/KisQuoteClient` 와 `ledger/infrastructure/KisClient` 스켈레톤 · 조회 메서드만(계좌 잔고 GET · 체결내역 GET · 국내/해외 시세 GET) · 주문 · 출금 메서드 정의 금지 · 인증(앱키 · 앱시크릿 · 접근토큰 갱신) · 조회 API 1건 호출 성공 · CSV import 1순위 경로 유지 · 종합/모의계좌 선택 설정)은 FEATURE-001 이 `ADR-002` 로 삭제되고 계좌 연동이 영구 Non-Goal(감사 문서 B12)이 되어 보류됐다. `ledger/infrastructure/KisClient`(잔고 · 체결 GET)는 만들지 않는다. FR-15 의 CSV import 도 없다. 남을 수 있는 것은 국내 · 미국 시세 조회(`KisQuoteClient`)뿐이다. KIS 절은 Q2 닫힘 뒤 `SRV-REQ-040`(F011)이 대체했다(`KisClient.ts` · `KisRealtimeClient.ts`). 후속 `SRV-REQ-012`(F001)는 `ADR-002` 로 삭제됐다.
  - 2026-10-29 전수 조사: FR-1 · 20~24 · 31 · 40~42 는 대부분 구현됨 — 컨텍스트 `src/{auth,market,news,notification,portfolio}` · 동면 410 `shared/presentation/goneMiddleware.ts`(`SRV-REQ-007` 체크리스트) · 스케줄러 `shared/infrastructure/scheduler.ts` · 추적 `.js` 0건. FR-30 은 미완 → to-do → in-progress. 온보딩은 `auth` 안이 아니라 조합 컨텍스트 `src/onboarding`이고 `plan` 컨텍스트는 없다(판정은 거래 수 · goal 행).
  - 2026-10-30 FR-30 · 34 정정 → 닫힘 — 서버 `market-price-update` 잡은 `market_assets` 의 유일한 정기 쓰기이고 BFF `price-updater.worker` 는 `market_assets` 를 쓰지 않는다(관심 목록 · 보유 가격만). FR-34 의 "BFF 단일 경로"는 코드에 없던 경로다. 잡을 지우면 코치 판정 가격 신선도(`inputFreshness` · `preflight`)가 막힌다 → 잡 유지, 단일 경로 = 서버(`ADR-006` `market-ingest` 와 같은 방향). FR-33 은 지운 워커가 없어 측정 대상 없음. `MarketAsset` 정기 갱신은 서버 잡 단일 경로다(재기동 1초 안에 다시 씀). 근거 `SRV-REQ-007` 체크리스트 · 루트 `F000-legacy-cleanup`.
  - 열린 질문: Q2(감사 문서) 자산군 3종 유지 여부 · KIS 오픈API 인증 방식과 조회 한도(앱키 · 앱시크릿 · 접근토큰 갱신 주기) · 종합계좌와 모의계좌 중 개발 대상(모의계좌로 시작이 안전) · 이관 중 경로 유지(FR-5)를 위해 `app.ts`가 새 컨텍스트의 라우터를 옛 경로에 마운트해야 하는데 지저분하면 경로 변경을 프론트와 함께 하는 것도 방법.
  - 옛 수용 기준 표기: `ledger` 컨텍스트가 없으므로 FR-3 의 상대는 `portfolio` · `plan`. 확인 항목 `KisQuoteClient`·`KisClient` 스켈레톤 · KIS 조회 1건 은 Q2 결정 전 확인하지 않는다.
- **2026-11-02**: 실행 스크립트 `ops/run-news.sh` 가 공용 `ops/lib-run.sh` 를 쓴다 — 종료 신호에 프로세스 그룹 전체 · 시작 때 같은 폴더 옛 프로세스 정리 · (REST · WS) 포트 대기. 재시작 고아 0. 코드 무변경. 루트 `requirements/specs/done/OPS-002-local-process-supervisor.md` FR-6
- **2026-11-02**: `news-crawler.worker`(유지 판정 그대로)를 launchd 상시로(`com.salt.news`, `ops/run-news.sh`) — 09-29 09:01 UTC 뒤 한 달 멈춘 채 발견. 코드 무변경. 루트 `requirements/specs/done/OPS-002-local-process-supervisor.md`
- **2026-10-30**: **FR-30 · 34 정정 → 닫힘** — 이중 갱신이 아니었다(서버 잡 `market_assets` · BFF 워커 관심 목록 · 보유). `market_assets` 단일 경로는 서버 잡. FR-33 측정 대상 없음(지운 워커 0). 코드 무변경. 루트 `F000-legacy-cleanup`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: **스토리보드 갭 감사 + ADR-002 반영.** 추가: FR-7(`HoldingProbeAdapter` — 추적 판정 · 수량 목표가 보유를 ACL 로 읽는다, D8 · B5). 개정: FR-3 · 4 `ledger` ACL → `portfolio`(B12) · KIS 절 전체 **보류(Q2)**, `ledger/KisClient` 만들지 않음 · 알림 2종 → 1종 · `price-history.worker` 유지 근거 F001 → F004 · 삭제된 SRV-REQ-012 후속 제거. 정리 항목(레거시 모델 · 중복 worker · 동면 410 · `AssetType`)은 **본문 그대로** — FEATURE-000 이 이 REQ 를 가리킨다. 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
