---
id: BFF-REQ-008
feature: F000
area: bff
kind: API
title: "공통 > 정리 · 편집 > 화면 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, bff, contract]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

초대, 뉴스, 관심 종목, 보유 요약, 검색, 알림의 API 모양을 정의한다.

문장은 화면이 만들고 BFF는 코드와 값만 보낸다. 뉴스 북마크 API는 아직 없다.

## API Specs

| API | 로그인 | 응답 |
|---|---|---|
| `GET /api/app/onboarding/invite/check?code=` | 불필요 | `{ valid, reasonCode? }` |
| `POST /api/app/onboarding/invite` | 불필요 | `{ accessToken, refreshToken, user }` |
| `GET /api/app/news?symbol=&limit=5` | 불필요 | `{ items }` |
| `GET /api/app/watchlist` | 필요 | `{ items, tracked }` |
| `POST /api/app/watchlist` · `DELETE /:id` | 필요 | 201 · 204 |
| `GET /api/app/portfolio/summary` | 필요 | 보유 요약 |
| `GET /api/app/search?q=&assetType=&limit=20` | 필요 | `{ items, tracked }` |

#### 뉴스 한 건 (FR-4 · FR-5 · FR-15)

`id`, `title`, `summary`, `imageUrl`, `source`, `publishedAt`, `url`, `sentiment`(`positive` · `neutral` · `negative` · `null`), `symbols[]`, 측정 태그. 본문 전체는 없다.

#### 관심 종목 한 줄 (FR-6 · FR-20)

`id`, `assetType`, `symbol`, `name`, `currentPrice`, `priceChange24h`, `priceStale`, `lastUpdated`, `isHeld`

#### 검색 한 줄 (FR-18)

`assetType`, `symbol`, `name`, `logoUrl`, `currentPrice`, `changeRate`, `isTracked`, `isHeld`. `tracked.count`는 보유가 아닌 관심 종목 수다.

#### 보유 요약 (FR-7 · FR-8)

종목별 `symbol` · `assetType` · `name` · `logoUrl` · `valueKrw` · `pnlRate`, `totalKrw`, `fxRateUsed`, `fxBasisCode: "current_rate"`, `namesDegraded`, `status`

#### 알림 (FR-1~3)

`id`, `kind`, `symbol`, `messageCode`, `params`, `target`, `isRead`, `createdAt`. 목록은 `{ alerts, unreadCount, nextPage }`다.

#### Error

| 코드 | 경우 |
|---|---|
| 403과 `reasonCode` | 초대 실패 (FR-9) |
| 409 `TRACKED_ASSET_LIMIT` | 추적 상한 (FR-19) |
| 410 | 닫은 경로 (FR-11) |
| 422 | 모르는 차트 기간 (FR-12) |

## API Integration

### 1. 요청 조건

- 뉴스는 로그인 없이 연다. 같은 화면의 차트와 심리가 공개라서 뉴스만 막지 않는다.

### 2. 응답 → 화면 매핑 (FR-8 · FR-14 · FR-21)

| 상황 | 결과 |
|---|---|
| 금액을 못 구함 | `null`. 0으로 채우지 않는다 |
| 종목 이름 조회 실패 | 종목 코드와 `namesDegraded`. 금액은 보여준다 |
| 알림 | 금액 없음, 문장 없음 |
| 초대 확인 | 사용 상한 초과 여부는 알리지 않는다 (FR-10) |

- 기존 API에는 필드를 더하기만 한다.

### 3. 남은 것 (FR-13 · FR-16 · FR-17)

- 북마크 API(`GET /api/app/news/bookmarks`, `POST` · `DELETE /api/app/news/:id/bookmark`). 목록 항목은 뉴스와 같은 타입이고, 북마크 여부는 로그인 요청에만 싣는다.
- 타입을 화면과 공유하지 못한 것이 있다. BFF가 화면 작업 공간 밖에 있다.

### 4. 없어진 것

- `GET /api/app/onboarding/status`는 410이고 `BFF-REQ-046`의 새 API로 바뀌었다.
- `/api/goals`는 저축 API로 바뀌었다.

## Changelog

- 관련 문서: `BFF-REQ-007` · `BFF-REQ-028` · `BFF-REQ-036` · `BFF-REQ-040` FR-16 · `BFF-REQ-046` · `SRV-REQ-008` · `SRV-REQ-009` · `SRV-REQ-048` FR-1 · `FE-REQ-012` · `FE-REQ-055` FR-4 · `RN-REQ-006`(앱 폐기 `ADR-012`) · `checklists/BFF-REQ-008.md`
- 구현: `onboarding.routes.ts` · `news.viewmodel.ts` · `app-watchlist.service.ts` · `app-portfolio.service.ts` · `asset-search.viewmodel.ts`(`AssetSearchVM`) · `alerts.viewmodel.ts`
  - 이전: 알림 1종 · 2종, `OnboardingStatusViewModel`(`link_account` 단계), 뉴스 Auth 필요, 목표 수량 필드 proxy 통과(F000 `FR-21` — 저축 API 로 대체)
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-12**: F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — `/api/app/news?symbol=` 의 upstream 을 서버 `/news?symbol` → `/market-intelligence/:symbol/news` 로(측정 태그가 붙는 market 종목 뉴스, 둘 다 공개 경로). 같은 기사 · 순서 대조(5종목). `viewCount` 는 그 경로에 없고 화면이 쓰지 않는다
- **2026-11-09**: 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068` 주인) — `news.controller` · `news.routes` 에 코인 기사 본문 `/api/app/news/:id/body`(로그인 · uuid 아니면 400)
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): `GET /api/app/onboarding/status`(`OnboardingStatusViewModel`) 은퇴 → `BFF-REQ-046` FR-6 새 계약. 초대 경로(`/invite/check` · `/invite`)는 그대로 `066ba971`
- **2026-11-03**: MONEY-S1a — `3e5e0d42` — `gone.middleware.ts`(동면 410, 이 REQ FR-11)에 은퇴 목록 `RETIRED_PATHS` 를 더했다. 동면 경로 동작 · 테스트 무변경
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`). 파일 1개(경로 이동 내용 무변경 0 · 수정 1 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- **2026-10-30**: 화면 계약 구현 — `GET /api/app/search` 뷰모델 `{ items: [{ assetType, symbol, name, logoUrl, currentPrice, changeRate, isTracked, isHeld }], tracked }`(`AssetSearchResultVM` 이름 대신 `AssetSearchVM`) · FR-19 409 `TRACKED_ASSET_LIMIT` + 두 수 · 관심 목록 `tracked` · 행 `isHeld` — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-30**: F004 슬라이스 19 차트 1주 탭 — FR-12 개정 3종(`week`, `a6accc80`). 응답은 서버 차트 그대로 전달. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-29**: 전수 조사 — FR-12 기간 2종 · 수용 기준 구현분 표시
- **2026-10-28**: `AlertVM` 을 열었다(FR-1~3, `ed1615f` · `BFF-REQ-007` C절). `GET /api/app/alerts` → `{ alerts: AlertVM[], unreadCount }`. 개정: `symbol` 추가 · `params` 값 `string` 만(금액이 숫자로 새는 길을 닫는다 — 서버 `messageGuard` 와 같은 기준). Open Question "코드별 `params` 좁히기"는 코드가 하나(`coach.decision_changed`)라 아직 열어 둔다
- **2026-10-08**: F011 슬라이스 3b — 보유 요약에 국내 주식 행이 생겼다. 이름 · 로고는 국내 주식 보유가 있을 때만 서버 `/market/kr/assets?codes=` 로 붙이고, 실패 · 404 면 코드 + `namesDegraded`(코인 이름 조회와 같은 규칙). 응답 모양 무변경. 근거 `BFF-REQ-040` FR-16
- **2026-09-23**: 보유 요약 항목에 `logoUrl`(추가 · null 허용) — 홈 보유 목록 종목 아이콘. 주소 규칙은 서버 시세 목록의 것을 그대로 옮긴다
- **2026-09-22**: FR-11 동면 경로 410 을 닫았다(`BFF-REQ-036`). `/api/app/feed` · `/api/missions*` · `/api/users/points/*` · `/api/users/achievements` · `/api/dashboard*` → `410 ENDPOINT_DORMANT`. 남은 것: FR-13(`packages/core` 공유). 근거: `requirements/reports/checklists/BFF-REQ-008.md` §5
- **2026-09-21**: 스토리보드 갭 감사 + ADR-002 반영. 신규 계약 3개: `GET /api/app/search`(`AssetSearchResultVM`, D8) · `GET /api/app/news/bookmarks` · `POST·DELETE /api/app/news/:id/bookmark`(D5). 기존 계약 변경: watchlist `409 TRACKED_ASSET_LIMIT` · `tracked` · 뉴스 `sentiment` · `symbols` · `isBookmarked?`(B11) · 목표 수량 통과(B5). 규약 FR-15~21 추가. 개정: FR-1 · `AlertVM.kind` 2종 → 1종. 관심 종목 뷰모델에 신호 필드 없음(D4) 명시. 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
- **2026-09-18**: 신규 계약 중 다섯을 열고 `in-progress` 로 옮겼다. 닫힌 것: `GET·POST·DELETE /api/app/watchlist` · `GET /api/app/news` · `GET /api/app/portfolio/summary`. 남은 것: 온보딩 3개(`invite/check` · `invite` · `status`) · 제거 목록(`/api/auth/register` 등). 근거: `requirements/reports/checklists/BFF-REQ-008.md`
- **2026-09-18**: 온보딩 3계약을 열고 제거 목록을 닫았다. `invite/check`(무인증·rate limit) · `invite`(무인증·`403 { reasonCode }`) · `status`(인증). FR-9·10 통과, FR-13(`packages/core` 공유)은 미충족 — `bff` 가 workspace 밖이다. 남은 것: 동면 경로 410(FR-11). 근거: `requirements/reports/checklists/BFF-REQ-008.md`
