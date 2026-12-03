---
id: SRV-REQ-008
feature: F000
area: srv
kind: FUNC
title: "투자 · 뉴스 > F000 정리·편집 기능 정의 — 초대제 인증 · 관심종목 · 추적 자산 · 뉴스 · 알림 1종 · 목표 수량"
priority: high
labels: [스키마 정의, 투자, ddd, domain, auth, invite, watchlist, news, notification]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-scope-reset.md, pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

F000 의 서버 도메인 동작을 정의한다. 신규 엔진이 아니라 기존 것을 고치고 좁히는 일이고, 새로 생기는 도메인 로직은 초대 코드 검증과 알림 종류 제한 둘뿐이다. 나머지는 기존 로직을 컨텍스트로 옮기는 작업이다.

초대제 인증 · 관심 종목 · 추적 자산 검색 · 뉴스 · 차트 기간 · 보유 요약 · 목표 수량을 다룬다. 초대 · 인증 규칙은 지금 Kotlin `identity`(`SRV-REQ-048`), 알림 규칙은 Kotlin `notification`(S2c)이 가진다.

## Data Definition

### 컨텍스트 배치

| 컨텍스트 | domain | application |
|---|---|---|
| `auth` | `InviteCode` Aggregate · `Session` VO · `InviteCodeStore` · `UserCountProbe` · `policy/inviteAcceptance` | `AcceptInviteCode` · `Login` · `RefreshSession` |
| `market` | `Watchlist` Aggregate · `MarketAsset` VO · `WatchlistStore` · `MarketAssetProjection` · `CandleProbe` · `HoldingProbe` · `policy/trackingLimit` | `AddToWatchlist` · `RemoveFromWatchlist` · `ListWatchlist` · `GetMarketOverview` · `GetCandles` · `SearchAssets` |
| `news` | `NewsArticle` VO · `NewsStore` · `NewsProjection` · `BookmarkRepository` | `ListNews` · `GetNewsBySymbol` · `AddBookmark` · `RemoveBookmark` · `ListBookmarks` |
| `notification` | `Notification` Aggregate · `NotificationKind` enum · `NotificationStore` · `policy/kindGate` | `ListNotifications` · `MarkRead` · `CreateNotification` |

### 초대 코드 (글로벌 플랜 1-1절: 비공개 · 초대제, 본인 + 최대 10명)

| 항목 | 동작 |
|---|---|
| 검증 (FR-1) | `AcceptInviteCode`는 코드 존재 · 미사용(`usedByUserId == null`) · 미만료(`expiresAt > now`) · 활성 계정 수 < 상한(10)을 전부 검증한다 |
| 실패 (FR-2) | 도메인 예외 `InviteCodeNotFoundError` · `InviteCodeAlreadyUsedError` · `InviteCodeExpiredError` · `InviteQuotaExceededError`. 각각 `code`와 `ErrorKind`를 갖는다 |
| 계정 수 (FR-3) | 상한은 `UserCountProbe`(Port)로 조회한다. `auth` 도메인이 `User` 테이블을 직접 세지 않는다 |
| 동시 사용 (FR-4) | 코드 사용은 원자적이다. 같은 코드를 동시에 쓰면 하나만 성공한다 — `usedByUserId` 조건부 UPDATE 또는 유니크 제약 |
| 가입 경로 (FR-5) | 코드 없이 계정이 생성되는 경로가 없다. `register` 유스케이스를 만들지 않는다 |
| 상한 (FR-6) | 상한(10)은 설정값이다. 코드 상수로 두지 않는다 |
| 실패 기록 (FR-7, Should) | 실패한 코드 시도를 기록한다(무차별 대입 탐지). 잠금 정책은 만들지 않는다 — 사용자 ≤10명이고 잠금이 본인을 막을 위험이 크다 |

### 인증 축소

| 항목 | 동작 |
|---|---|
| 유지 (FR-10) | `Login` · `RefreshSession` |
| 제거 (FR-11) | `Register` · `ChangePassword` · `DeleteAccount` 유스케이스. 화면도 함께 제거한다(`FE-REQ-011`) |
| 토큰 (FR-12) | 토큰 만료 · 재발급 경로는 유지한다. 인증 표면이 줄어도 세션 관리는 필요하다 |

### 알림 1종 제한

| 항목 | 동작 |
|---|---|
| 종류 (FR-20) | `NotificationKind`는 `signal_update` 1종이다(`ADR-002` · 감사 문서 D5). 목록 · 읽음 · 모두 읽음 · 안 읽은 수는 `FEATURE-006` 이 소유한다. 뉴스 북마크는 알림 종류가 아니다(FR-93) |
| 관문 (FR-21) | `policy/kindGate`가 그 외 종류의 생성을 거부한다. 기존 row의 다른 타입은 지우지 않고, 목록 · 안 읽은 수는 1종만 보여 준다(`SRV-REQ-028` FR-94) |
| 동면 (FR-22) | 센티먼트 · 고래 · 스마트머니 알림 생성 코드를 실행하지 않는다. 코드는 남기고 호출을 끊는다 |
| 조회 유지 (FR-23) | `MarketSentiment`·`WhaleTransaction` 조회 경로는 유지한다. 프리뷰 화면(심리 온도계 · 스마트 머니 게이지)이 계속 읽는다 |
| 금액 (FR-24) | 알림에 금액을 담지 않는다. 잠금 화면에 자산 금액이 뜨면 안 된다 |
| 문구 (FR-25) | 알림 문구를 서버가 만들지 않는다. 코드만 주고 프론트 `shared/i18n`이 문장을 만든다 |

### 관심 종목

| 항목 | 동작 |
|---|---|
| CRUD (FR-30) | watchlist CRUD를 `market` 컨텍스트로 옮긴다. 동작을 바꾸지 않는다 |
| 유니크 (FR-31) | `@@unique([userId, assetType, symbol])`를 유지한다 |
| 자산군 (FR-32) | 코인과 국내 주식(`kr_stock`)을 받는다. 미국 주식(`us_stock`)은 착수 때 연다 |
| 시세 (FR-33) | 관심 종목 목록에 현재가 · 변동률을 포함한다. 화면이 별도 조회하지 않게 한다 |

### 뉴스 실데이터

| 항목 | 동작 |
|---|---|
| 조회 (FR-40) | 심볼별 뉴스 조회를 제공한다. 프리뷰가 종목을 바꿀 때마다 부른다 |
| 정렬 (FR-41) | `publishedAt` 내림차순. 개수 상한(기본 5) |
| 항목 (FR-42) | 제목 · 요약 · 이미지 · 출처 · 발행시각을 준다. `viewCount`는 선택이다(프리뷰에 필요한지 확인) |
| 빈 결과 (FR-43) | 뉴스가 없으면 빈 배열이다. 더미를 만들지 않는다 |
| 수집 (FR-44) | `news-crawler.worker`를 유지한다. 실데이터가 필요하다 |

### 차트 period

| 항목 | 동작 |
|---|---|
| 유효값 (FR-50) | `period` 유효값은 `minute` · `day` · `week` · `month`. `miniute`(오타)를 받지 않는다. `minute` · `day` · `week` 를 구현했고 `month` 는 소비 화면이 생길 때 연다(그전엔 FR-51 대로 422) |
| 거부 (FR-51) | 잘못된 `period`는 422로 거부한다. 조용히 기본값으로 처리하지 않는다 |
| 선행 (FR-52) | 프론트가 `miniute`를 보내고 있었다(`constants/api.ts`). 프론트 수정이 선행이고, 그 뒤에 서버가 오타를 받지 않는다 |

### 포지션 요약 — 홈 "주식" 섹션용

| 항목 | 동작 |
|---|---|
| 보유 요약 (FR-60) | 종목 · 평가금액 · 손익률 · 자산군을 준다. 홈의 빈 "주식" 섹션을 채운다 |
| 합산 (FR-61) | 3자산군을 원화로 합산한다. 미국주식은 현재 환율을 쓴다. 미국주식 포함 여부는 `Q2` 결정에 달렸다 |
| 환율 표시 (FR-62) | 환율 기준을 응답에 표시한다(`fxRateUsed` · `fxBasisCode`) — 지금은 자리만 있고 `null` 이다 |
| 조회 (FR-63) | Projection으로 조회한다. Aggregate를 로드하지 않는다 |

### 추적 자산 · 종목 검색

추적 자산 = 관심 종목(`InvestmentWatchlist`) ∪ 보유 종목(`PortfolioHolding`, 수량 > 0). 새 Aggregate 를 만들지 않는다(`DB-REQ-001` FR-50). 근거는 `FEATURE-000` FR-40 · 41 · 감사 문서 D8.

| 항목 | 동작 |
|---|---|
| 검색 (FR-80) | `SearchAssets(userId, q, assetType?, limit)`. `MarketAsset` 활성 종목을 심볼 · 한글명 · 영문명 부분 일치로 찾는다. 결과마다 `isTracked` · `isHeld` 를 붙이고 `tracked { count, limit }` 를 함께 준다 |
| 상한 (FR-81) | `policy/trackingLimit`: 보유가 아닌 관심 종목 수 < 상한일 때만 `AddToWatchlist` 가 성공한다. 이미 보유한 종목의 추가는 상한과 무관하게 성공한다. 상한은 설정값(`TRACKED_ASSET_LIMIT` 기본 10)이고 코드 상수로 두지 않는다. 중복 검사가 상한보다 먼저다 |
| 초과 (FR-82) | `TrackedAssetLimitError`(`code: TRACKED_ASSET_LIMIT`, `ErrorKind: Conflict`, 409). 응답에 `trackedCount` · `trackedLimit` 을 담는다 — 두 수는 `DomainError.details` 로 본문 최상위에 싣는다(Shared Kernel 확장, `ddd-shared.md` §2) |
| 보유 판정 (FR-83) | `isHeld` 는 `HoldingProbe`(Port) → `portfolio` 공개 API(`HeldAssetsAdapter` → `portfolio.api.listHoldings`, 수량 0 제외)로 읽는다. `market` 이 `PortfolioHolding` 을 Prisma 로 직접 읽지 않는다 |
| 쿼리 수 (FR-84) | 요청당 관심 · 보유 심볼 집합을 한 번씩 읽는다. 결과 행마다 조회하지 않는다(`DB-REQ-004` FR-41) |
| 자동 정리 (FR-85) | 상한을 넘은 상태(보유 매도로 관심만 남은 경우)를 자동으로 정리하지 않는다. 새 등록만 막는다(`FEATURE-000` OQ-2 기본안) |
| 빈 검색어 (FR-86) | 검색어가 비면 결과 대신 `tracked` 목록(관심 ∪ 보유)을 준다. 검색어는 로그에 남기지 않는다(`q=*`) — 관심 종목은 투자 의도다 |
| 검색 대상 (FR-87) | 코인(`MarketAsset`) + 국내 주식(`KrStockMaster`, 소유자만 — 비소유자는 마스터를 읽지도 않는다). 미국 주식(`stock`)은 시세 원천이 없어 제외. 주식 시세 소스를 이 REQ 에서 만들지 않는다 |

### 뉴스 — 감정 · 종목 · 북마크

북마크 유스케이스와 route 는 이미 있다(`src/news/application/ManageBookmarks.ts` · `news.routes.ts` `POST /bookmark` · `GET /bookmarks` · `DELETE /bookmark/:id`). 근거는 `FEATURE-000` FR-42 · 43 · 감사 문서 B11 · D5.

| 항목 | 동작 |
|---|---|
| 필드 고정 (FR-90) | 뉴스 목록 · 심볼별 뉴스 · 북마크 목록 응답 항목에 `sentiment`(`positive` · `neutral` · `negative` · `null`)와 `symbols: string[]` 가 빠지지 않는다. 계약 테스트로 고정한다 |
| 감정 값 (FR-91) | `sentiment` 값이 셋 밖이면 `null` 로 내보낸다. 서버가 값을 추정해 채우지 않는다 |
| 북마크 여부 (FR-92) | 인증 헤더가 있으면 목록 항목에 `isBookmarked: boolean` 을 붙이고, 없으면 필드를 생략한다(공개 경로 유지 — `BFF-REQ-008`) |
| 알림 없음 (FR-93) | 북마크는 알림을 만들지 않는다. `notification` 컨텍스트를 부르지 않는다(D5) |
| 해제 경로 (FR-94) | `DELETE /bookmark/:id` 의 `:id` 는 `newsId` 다(북마크 row id 가 아니다 — `RemoveBookmark.execute(userId, newsId)`). 계약 문서에 그렇게 적는다 |
| 감정의 쓰임 (FR-95) | 감정은 표시용이다. `ai-coach` 점수 입력 · 알림 트리거로 쓰지 않는다(스토리보드 `news` "뉴스가 하지 않는 것") |

### 목표 수량

대상은 `src/modules/goals`(DDD 이관 전)였고 저축은 Kotlin 으로 옮겼다. 근거는 `FEATURE-000` FR-44 · 감사 문서 B5(기본안, Should).

| 항목 | 동작 |
|---|---|
| 입력 (FR-100) | 목표 생성 · 수정이 `targetAmount` 또는 `targetQuantity` + `symbol` 중 정확히 하나를 받는다. 둘 다 / 둘 다 없음은 422 |
| 정밀도 (FR-101) | `targetQuantity` 는 `Decimal` 로 받고 계산한다. `Float` 경유 금지(`DB-REQ-002` FR-2) |
| 진행률 (FR-102) | 수량 목표의 `currentQuantity` · `progressRate` 는 서버가 보유 수량(`portfolio` 공개 API) ÷ `targetQuantity` 로 계산해 응답에 싣는다. 저장하지 않는다(`DB-REQ-001` FR-43) |
| 호환 (FR-103) | 금액 목표의 기존 동작 · 응답은 바꾸지 않는다. 필드 추가만 한다(`goalType: 'amount' \| 'quantity'` 파생) |
| 적립 (FR-104) | 수량 목표에 `POST /goals/:id/savings`(금액 적립)를 부르면 422 다. 수량은 보유가 말한다 |

### 동면 — 코드는 남기고 호출을 끊는다

| 항목 | 동작 |
|---|---|
| 이관 안 함 (FR-70) | `mission` · `feed` · `dashboard` · `insight-ranking` 유스케이스를 DDD로 옮기지 않는다. `src/modules/` 아래 그대로 둔다(`DORMANT_PATHS` 410) |
| 등록 안 함 (FR-71) | 그 route를 등록하지 않는다. 코드 · 모델은 삭제하지 않는다 |
| 되살리기 (FR-72) | 되살리기 테스트를 1회 수행한다: route 재등록 → 200 → 되돌림(`/api/missions`) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 은퇴: FR-13(온보딩 상태 계산 `invite` → `link_account` → `set_plan`, `policy/onboardingProgress`, 2026-09-21 개정으로 2단계가 "첫 보유 기록 입력"(건너뛰기 가능, 감사 문서 B12)이었다) · FR-14(온보딩 완료 판정 입력 `portfolio`(보유 기록 존재) · `plan`(설정 존재) 공개 API, ACL) — 2026-11-06 서버 S3a 로 옛 3스텝 온보딩 은퇴, 도메인 선택 온보딩(`SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4)으로 대체. 조합 컨텍스트 `onboarding` · 계약 `/api/onboarding/status` · `/api/app/onboarding/status` · 단계 키 `link_account` · `first_holding` · `set_plan` · 건너뛰기 은퇴. 규칙: 루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`.
  - 2026-10-29 전수 조사 때 정정: FR-70~72(동면 · 되살리기)는 2026-10-27 `SRV-REQ-007` 에서 구현 · 초대 · 인증 · 온보딩 · watchlist · 뉴스 · period 수용 기준은 2026-09-18 Changelog 두 행이 닫았다(`auth/application/AcceptInviteCode.ts` · `onboarding/application/GetOnboardingStatus.ts`) · FR-32 `AssetType` 3값: `kr_stock` 은 F011 이 닫음(2026-10-07), `us_stock` 은 미국 주식 착수 때. 본문 이전 값: FR-20 은 2026-09-21 개정으로 2종(`tax_deadline` 포함) → 1종, FR-14 입력은 `ledger` → `portfolio`(`ledger` 컨텍스트는 ADR-002 로 생기지 않음).
  - 구현이 REQ와 다른 지점(2026-10-28): FR-21 "기존 row 읽기 허용"을 "지우지 않는다"로 읽었다 — 목록 · 안 읽은 수 · 읽음 · 모두 읽음은 1종만 본다(안 읽은 수가 목록과 같아야 하고 `DB-REQ-022` FR-83, F006 이 같은 경로를 1종으로 좁힌다 `SRV-REQ-028` FR-94, 옛 종류를 따로 보여 줄 화면이 없다. 로컬 DB 알림 행은 0건이었다). 알림 생성 HTTP 경로는 만들지 않았다(`SRV-REQ-009` FR-12) — 만드는 쪽이 서버 안(코치 · 이후 F003 밴드)뿐이라 공개 API 가 생성 지점이고 거부는 `ErrorKind.Blocked` → 422 다.
  - 구현 중 드러난 사실(2026-09-18): `ListWatchlist` 가 Prisma `Decimal` 을 그대로 내보내 JSON 에서 문자열(`"158000000"`)로 나갔다(소비처가 없어 아무도 몰랐다) · `/api/portfolio/internal/update-prices` 를 부르는 곳이 없어 보유 평가금액이 생성 이후 영원히 0 이었다(BFF 워커가 관심 목록 쪽만 밀어 넣고 있었다) · 그 유스케이스가 심볼마다 조회를 돌아 5초마다 100번이라, 한 번 읽고 해당 보유만 갱신하도록 바꿨다(`findBySymbols`) · FR-61 · 62 의 환율 필드는 자리만 만들고 `null` 이다(보유가 전부 원화 크립토이고 `fx` 컨텍스트가 없다 — 미국주식이 들어올 때 응답 모양이 바뀌지 않게).
  - 식별자 보충: 도메인 선택 온보딩 근거 `FEATURE-015` FR-1 · 옛 온보딩 유스케이스 `GetOnboardingStatus` · 뉴스 프리뷰가 상수였고 제목에 테스트 문자열(`faskdljf…`)이 남아 있던 것을 실데이터로 바꾼다 · 수용 기준 `period=miniute` 는 422 · 추적 자산 계산 범위는 스토리보드 `search` extra · 빌드 산출물 위치 `src`.
  - 열린 질문: 초대 코드 발급을 시드로만 할지(10명이면 시드로 충분, `FEATURE-000` FR-23) · 계정 상한 초과 시(상한이 설정값이라 문제 아님) · `viewCount` 가 프리뷰에 필요한지 · 홈 "주식" 섹션이 3자산군 전부인지(제목이 "주식"이라 크립토 제외 가능성, PM 확인) · `Q2`(감사 문서) 미국주식 원화 합산(FR-32 · 61 · 62) · 추적 자산에만 지표 · 코치를 계산할지(F000 은 판정 `isTracked` 만, 계산 범위 축소는 F004 가 소비, `FEATURE-000` OQ-4) · 같은 종목 수량 목표가 둘이면 목표별로 나눠 셀지(기본은 나누지 않음, `FEATURE-000` OQ-3).
  - 선후 관계: 선행 `SRV-REQ-006`(DDD) · `SRV-REQ-007`(정리) · `DB-REQ-001`(`InviteCode`·`AssetType`·`Goal` 수량 — FR-40~43) · 정리 항목(레거시 모델 · 중복 worker · 동면 410 · `AssetType`)은 `SRV-REQ-007` · `SRV-REQ-010` 이 가진다(감사 문서 §4 `scope` 행, 2026-10-30 레거시 모델 drop 완료 · 중복 worker 는 중복 아님으로 정정, 루트 `F000-legacy-cleanup`) · 연동 `FE-REQ-011`(F000 FUNC)이 `period` 오타를 먼저 고친다 · 규칙 `ddd-domain.md` · `ddd-application.md`.
  - 수용 기준 확인 완료분: `NotificationKind` 1종 · 그 외 종류 생성 거부(2026-10-28 `notification/domain/NotificationKind` · `kindGate` 422) · 센티먼트 · 고래 알림 생성 코드 0건(`SentimentAlert` · `SmartMoneyAlert`, 모델만 남음) · 알림 페이로드 금액 0건(`messageGuard`) · 알림 문구 코드화(`messageCode` + `params`, `title` · `message` 새 행 NULL) · `period=week` 주봉 · `month` 422(2026-10-30). 나머지 항목(초대 검증 4개 · 도메인 예외 4종 · 동시 사용 · `register` 0건 · 설정값 상한 · 관심 종목 현재가 · 심볼별 뉴스 더미 0건 · 보유 요약 Projection · 검색 `isTracked` · `isHeld` · `tracked{count,limit}` · 북마크 알림 0 · 수량 목표 422 · 하위 호환 등)은 체크리스트 `requirements/reports/checklists/SRV-REQ-008.md` 가 진실이다.
- **2026-12-02**: 코인 판단 입력 셋 짝(`fix/srv-req-067-069-coin-judgment-inputs`) — 이 REQ 머리의 `salt-server/src/market/presentation/investment.routes.ts` 에 내부 시세 반영 경로 Swagger 설명 한 줄 — 숫자가 아닌 행 건너뜀 · `data.skipped`(`SRV-REQ-067`). 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F010-coin-judgment-inputs-slice.md`
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
- **2026-11-13**: F017 v4 순서 1b 짝(`feat/f017-v4-s1-scenario-always` — 이 REQ 가 머리 주인인 파일): `investment.routes.ts` 코인 why-moved Swagger 에 `cause` · 코인 원인 순서. 주인 REQ `SRV-REQ-053` FR-11 · 17 · `BFF-REQ-052` FR-6(앞당김) · `FE-REQ-063` FR-9
- **2026-11-12**: F016 단계 D(짝 — 이 REQ 가 머리 주인인 파일): `prisma/schema.prisma` 에 모델 `MoveExplanation` 하나 더함(주인 `DB-REQ-041` FR-8) — 기존 모델 변경 0
- **2026-11-11**: (1c): `feat/f017-s1c-collection`: `schema.prisma` 에 `MarketUniverseSnapshot` · `PriceFillMark`(`DB-REQ-044`). 관심 추가는 5분봉 따라잡기 순서(보유 · 관심 먼저)에 반영 — FR-80~87 계약 변경 0
- **2026-11-11**: **F017 v2 단계 3**(`feat/f017-s3-explain-always`) — `schema.prisma` 에 `ExplanationSnapshot`(`DB-REQ-043` FR-1) — 기존 모델 변경 0
- **2026-11-11**: `feat/f017-s2-checks-plain-line`: `schema.prisma` 에 모델 `TradeCheckLedgerEntry` → 표 `trade_check_ledger`(마이그레이션 `20261111130000_trade_check_ledger`, 추가만). 기존 모델 무변경. 주인 REQ 는 `SRV-REQ-053` · BFF `BFF-REQ-052` · FE `FE-REQ-064`
- **2026-11-10**: 밤: `schema.prisma` — `SymbolJudgmentSnapshot` 인덱스 하나(빗나간 사례 조회, 마이그레이션 `20261110210000`, `a7e63e9d` — 주인 `DB-REQ-017`). 스키마 파일이 이 REQ 를 가리켜 기록만
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-server/src/market/application/ManageWatchlist.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/application/SearchAssets.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/application/__tests__/searchAssets.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로
  - `salt-server/src/market/presentation/investment.routes.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
- **2026-11-10**: `presentation/dto/search.dto.ts` 에 `searchGroupsSchema` · `risingSectorsSchema` · `searchRelatedSchema` · 컨트롤러 셋 · 라우트 셋(`SRV-REQ-055` `dd0bbdcc`). 기존 `/api/investment/search` 무변경
- **2026-11-09**: `schema.prisma` — `KrIndexName` · 마스터 중분류 칸(F016 단계 C `DB-REQ-041`)
- **2026-11-09**: 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068` 주인) — `schema.prisma` 에 `NewsArticleBody`(`news_article_body` — `DB-REQ-042`)
- **2026-11-06**: 파일만 걸침(F016 단계 B) — `schema.prisma`(머리에 이 REQ) 에 국내 등락 원천 표 다섯(`DB-REQ-041`). 이 REQ 몫 무변경. 루트 `requirements/specs/done/F016-B-kr-news-flows-slice.md`
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): FR-13 · 14(온보딩 3스텝 판정 · 조합 컨텍스트 `onboarding`) **은퇴** — 도메인 선택 온보딩(`SRV-REQ-048` FR-1)으로 대체, Express `src/onboarding` 삭제 `7f2ba1ed`. 본문 그 자리 정정
- **2026-11-06**: 파일만 걸침(F016 단계 A) — `schema.prisma`(머리에 이 REQ) 에 국내 시장 상태 열 · 표(`DB-REQ-041`). 이 REQ 몫 무변경. 루트 `requirements/specs/done/F016-A-market-status-tags-slice.md`
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): FR-20~25 알림 1종 · 코드만 · 금액 관문 — 규칙은 Kotlin notification 으로 옮겼다(종류는 도메인마다 하나로). Express `notification` · Prisma 모델 삭제
- **2026-11-03**: `d69c310e` — `schema.prisma` 에서 `Goal` · `SavingTransaction` · enum 2 · User 관계 삭제(이 REQ 가 파일 머리 주인). 동면 대시보드 목표 요약 3쿼리 삭제
- **2026-11-03**: `c82be47c` — 온보딩 `set_plan` 프로브가 `GET /api/savings/goals/exists` 를 부른다(홈 카드 조립을 빌리지 않음). 실측 done true/false
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`1ec3b0c6`): `composition.ts` 온보딩 `set_plan` 프로브 — `prisma.goal.count` → Kotlin 저축 ~~`home-card`~~ `goals/exists`(**정정 2026-11-03 `c82be47c`** — 홈 카드 조립을 빌리지 않는다) 내부 REST(800ms · 실패 false). env `PLATFORM_API_URL`. 실측 done true / false
- **2026-11-02**: 파일만 걸침 — `coach/domain/ports.ts`(`ExplainCaller` · `ExplainHooks` · `LlmUsageStore.markDropped` · `CoachExplanation.provider`) · `composition.ts`(라우터 조립 · 부팅 감지 뒤 꽂기). 근거 `SRV-REQ-050`. 루트 `requirements/specs/done/F008-explain-llm-routing-slice.md`
- **2026-11-02**: 파일만 걸침 — `composition.ts`(이 REQ 가 머리 주석 주인)에서 env 를 `llmEnabled` 로. 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-11-02**: 파일만 걸침 — `coach/domain/ports.ts`(이 REQ 가 머리 주석 주인) `CoachExplanationInput.news` 에 `url` · `publishedAt`(F008 FR-44). 이 REQ 내용 무변경. 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`) · 관심 종목 시세 갱신을 한 문장 UPDATE 로(연결 풀 점유 → 위험 예산 조회 타임아웃 해소)(`e74fbbec`). 파일 2개(경로 이동 내용 무변경 0 · 수정 1 · 추가 1 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): 파일만 걸침 — `prisma/schema.prisma`(`KrIndexTick` 모델 · `KrIndexQuote` 열 3) · `src/composition.ts`(국내 요약 정책 · 수집 지수 합집합)
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): `composition.ts` 에 `PrismaMarketScheduleReader` 조립 · 예측이 보유 · 관심 국내 종목(`symbol` 만)을 읽는 근거로 FR-87(국내 추가 = 소유자만)을 인용
- **2026-10-30**: 파일만 걸침 — `schema.prisma`(이 REQ 가 머리 주석 주인)에서 레거시 `AIAnalysis*` 모델 drop(`DB-REQ-001` FR-1~3). 이 REQ 내용 무변경. 루트 `F000-legacy-cleanup`
- **2026-10-30**: F004 슬라이스 19 차트 1주 탭(`143904c3`) — **FR-50 `week` 구현**: `ChartPeriod.Week` · `ExchangeQuotePort.weeklyCandles`(Upbit `/candles/weeks`, 일봉과 같은 모양 · `date` = 그 주 월요일 KST). `month` 는 소비 화면이 없어 열지 않는다(FR-51 422 그대로). 코드 주석 4곳이 FR-50 · 51 을 `FE-REQ-010`(레이아웃 FR)으로 잘못 인용하던 것 정정(`36b09989`). 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-30**: **F000 종목 검색 · 추적 자산 상한 구현**(`feat/f000-asset-search` `34128987` · 커널 `36368363`). FR-80~87 — `SearchAssets` · `policy/trackingLimit`(보유가 아닌 관심 수 < `TRACKED_ASSET_LIMIT` 기본 10) · `TrackedAssetLimitError`(409 + `trackedCount` · `trackedLimit`, `DomainError.details`) · `HoldingProbe` = `HeldAssetsAdapter`(→ `portfolio.api.listHoldings`, 수량 0 제외) · 요청당 관심 · 보유 1회 · 자동 정리 없음 · 빈 검색어 = 추적 목록 · 검색어 로그 `q=*`. **FR-87 개정** — Q2 닫힘, 코인 + 국내(소유자만). 중복 검사가 상한보다 먼저. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-28**: **알림 1종 · 코드만 · 금액 없음을 닫았다**(FR-20~22 · 24 · 25, 루트 `F000-notification-kind-gate`, `feat/f000-notification-kind-gate` `3320883`). 새 `notification` 컨텍스트(레지스트리 기존 행) — 만드는 길은 공개 API `NotificationApi.publish` 하나이고 관문 셋(`policy/kindGate` · `messageGuard` 코드 형식 · 금액 인자)이 거기 있다. 코치 판단 변화는 `decision_change` + 완성 문장 → `signal_update` + `coach.decision_changed` + 코드 인자. 마이그레이션 `20261028100000_notification_message_code`(`messageCode` 추가 · `title`/`message` nullable). `modules/investment-notification` 삭제(경로 같음). FR-23 은 손대지 않음(조회 경로 그대로)
- **2026-10-27**: F011 슬라이스 6b(호가 · 시간외 단일가 · KIS 우선순위) — `market` 공개 팩토리에 국내 유스케이스 2개(`getOrderbook` · `pollAfterHours`) · `schema.prisma` `kr_stock_quotes` nullable 칸 5개 · `env.ts` 주석만(기본 속도 실험 기록 — 값 3 그대로). 이 REQ 의 관심 종목 · 추적 자산 규칙은 그대로(본문 `SRV-REQ-040` FR-51~53)
- **2026-10-26**: F011 슬라이스 6(국내 지수 · 투자자 순매수) — `market` 공개 팩토리(`application/api`)에 국내 유스케이스 4개 · `schema.prisma` 새 표 2개 · `env.ts` `KIS_SUMMARY_INDICES`. 이 REQ 의 관심 종목 · 추적 자산 규칙은 그대로(본문 `SRV-REQ-040` FR-49 · 50)
- **2026-10-08**: F011 슬라이스 3b — `UpdateHoldingPrices`(BFF 내부 시세 반영)가 `crypto` 보유만 갱신(`findBySymbols(symbols, assetType)`). 국내 주식 보유는 서버가 저장 시세로 평가(`RevalueKrStockHoldings`, `SRV-REQ-040` FR-34). 보유 요약 · 통계는 자산군을 섞어 그대로 합산(원화끼리)
- **2026-09-21**: **스토리보드 갭 감사 + ADR-002 반영.** 추가: FR-80~87(추적 자산 · 종목 검색 — 관심 ∪ 보유, 상한 10 설정값, 보유는 무관, `HoldingProbe`, D8) · FR-90~95(뉴스 `sentiment` · `symbols` 유지 · `isBookmarked` · 북마크는 알림 아님, B11 · D5) · FR-100~104(목표 수량, 기본안 B5). 개정: FR-20 알림 2종 → **1종** · FR-13 · 14 온보딩 2단계 → 첫 보유 기록(B12), 입력 `ledger` → `portfolio` · FR-32 · 61 **Q2 보류**. 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
- **2026-09-18**: **초대 코드·인증 축소·온보딩 상태를 구현했다.** 닫힌 것: FR-1~7(검증 4개 · 예외 4종 · `UserCountProbe` · 원자적 사용 · 상한 설정값 · 실패 기록) · FR-10~12(인증 축소, `register`·`ChangePassword`·`DeleteAccount` **유스케이스 0건**) · FR-13·14(온보딩 3단계 — **소스는 대체**). **남은 것**: FR-20~25(알림 2종) · FR-32(`AssetType`) · FR-61·62(환율) · FR-70~72(동면). 근거: `requirements/reports/checklists/SRV-REQ-008.md` §5~§8
- **2026-09-18**: **관심 목록·뉴스·차트·포지션 요약을 구현하고 `in-progress` 로 옮겼다.** 닫힌 것: FR-30·33(watchlist 동작 유지 + 현재가·변동률 포함) · FR-40~44(뉴스 — 이미 있던 조회를 소비처가 생겼다) · FR-50~52(`period` 422) · FR-60·63(보유 요약 · Projection 조회). **남은 것**: FR-1~7(초대 코드) · FR-10~14(인증 축소·온보딩 상태) · FR-20~25(알림 2종) · FR-32(`AssetType` 3값 — `DB-REQ-003` 대기) · FR-61·62(환율 — `fx` 컨텍스트 대기) · FR-70~72(동면). 근거: `requirements/reports/checklists/SRV-REQ-008.md`
