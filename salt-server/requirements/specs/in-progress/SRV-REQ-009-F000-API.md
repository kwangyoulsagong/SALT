---
id: SRV-REQ-009
feature: F000
area: srv
kind: API
title: "투자 > 정리 · 편집 REST API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, api, rest, contract, auth, 410-gone]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

가입 방식 정리, 꺼 둔 API의 410 응답, 차트 기간 값 정정, 종목 검색·관심 종목·뉴스 API를 정의한다.

지금 초대와 로그인은 Kotlin `identity`가, 알림은 Kotlin `notification`이 맡는다. 목표 API(`/api/goals`)는 이 서버에서 지워 404를 주고, BFF는 410을 준다.

## API Specs

### 초대 (Kotlin identity)

```
POST /api/auth/invite/accept
GET  /api/auth/invite/check?code=
```

| 경로 | 요청 | 응답 |
|---|---|---|
| accept | `{ code, email, nickname, password }` | `{ accessToken, refreshToken, user }` |
| check | `code` | `{ valid: boolean, reasonCode? }` |

| 규칙 | 내용 |
|---|---|
| FR-1 | 코드 없이는 계정을 만들지 않는다 |
| FR-2 | 실패는 403, `INVITE_NOT_FOUND` · `INVITE_ALREADY_USED` · `INVITE_EXPIRED` · `INVITE_QUOTA_EXCEEDED` |
| FR-3 | `check`는 유효성만. 계정을 만들지 않는다 |
| FR-4 | `check`의 `reasonCode`는 `not_found` · `used` · `expired`까지. 정원 초과는 노출하지 않는다. 시도 제한 |

### 제거 경로 (404) (FR-5 · FR-6)

| 경로 | 대체 |
|---|---|
| `POST /api/auth/register` | `invite/accept` |
| `PATCH /api/users/password` · `DELETE /api/users/account` | 없음 |

### 동면 → 410 (FR-7 · FR-8)

꺼 둔 8개 경로(`/api/missions*` · `/api/users/points/*` · `/api/users/achievements` · `/api/feed*` · `/api/dashboard*` · `/api/users/dashboard` · `/api/investment-insight/ranking*`(실제 `/top`)). 처음 한 번만 로그를 남긴다. 응답 본문은 `{ code: 'ENDPOINT_DORMANT', revivable: true }`. `/api/users/profile` · `/investment-insight/insights`는 살아 있다.

### 종목 검색 (FR-30)

```
GET /api/investment/search
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `q` | string | X | 0~30자. 빈 값은 추적 목록 |
| `assetType` | `crypto` \| `kr_stock` | X | `kr_stock`은 소유자만 |
| `limit` | number | X | 1~30 |

#### Response — 200

`{ items: [{ assetType, symbol, name, logoUrl, currentPrice, changeRate, isTracked, isHeld }], tracked: { count, limit } }`

| 코드 | 경우 |
|---|---|
| 400 | 형식 위반(Zod) |

- 인증 필수. `market/overview`와 별도 경로다(FR-31).

### 관심 · 시세

| 경로 | 계약 |
|---|---|
| `POST /api/investment/watchlist` | 상한 초과 409 `TRACKED_ASSET_LIMIT` + `trackedCount` · `trackedLimit`. 이미 관심인 종목 재추가는 기존 동작(FR-32) |
| `GET /api/investment/watchlist` | `tracked: { count, limit }` · `isHeld`(FR-33) · `currentPrice` · `priceChange24h` · `lastUpdated`(FR-10) |
| `GET /api/investment/market/overview` | `limit=100` · 정렬 5 · 순서 2 · 기간 7 유지(FR-11). 항목 `periodChange`(기준 시세 없으면 `null`) · `moveCard`. 모르는 기간 422 |
| `GET /api/investment/crypto/:symbol/chart` | `period` = `minute` · `day` · `week`(없으면 `day`). `miniute` · `month`는 422(FR-9). `week` 응답은 일봉과 같은 모양(`date`) |
| `GET /api/investment/crypto/:symbol/price` · `GET /api/market-intelligence/:symbol/sentiment` · 차트 | 모르는 심볼 404 `MARKET_SYMBOL_NOT_FOUND` |

### 포트폴리오 · 뉴스

| 경로 | 계약 |
|---|---|
| `GET /api/portfolio/summary` | `{ items[], totalKrw, fxRateUsed, fxBasisCode }`(FR-14). 3자산군 원화 합산 · `current_rate` 계약이지만 지금 `fxRateUsed` · `fxBasisCode`는 언제나 `null`(`fx` 없음) |
| `GET /api/news?symbol=&limit=` | `{ items[] }`. 없으면 빈 배열, 더미 0(FR-15) |
| 뉴스 목록 계열(`/api/news` · `/trending` · `/bookmarks` · `/api/market-intelligence/:symbol/news`) | `sentiment` · `symbols`, 인증 시 `isBookmarked`(FR-34) |
| 북마크 | `POST /api/news/bookmark { newsId }` 200(중복 `Already bookmarked`, 멱등) · `DELETE /api/news/bookmark/:newsId` 200 / 404 · `GET /api/news/bookmarks?page&limit`(FR-35) |

### 알림 · 목표 (이전됨)

| 번호 | 현재 |
|---|---|
| FR-12 · FR-13 | 알림은 `signal_update` 1종 · 금액 0. 경로 `/api/investment-notifications`는 삭제, `/api/notifications`(Kotlin)로. 옛 행은 남지만 목록 · 안 읽은 수는 1종만(`SRV-REQ-008`) |
| FR-36 · FR-37 | 목표 금액 / 수량 택일(`GOAL_TARGET_INVALID` · `GOAL_QUANTITY_NO_SAVINGS` 422), `goalType` · `progressRate` · `targetQuantity` · `currentQuantity` · `symbol`. Express `/api/goals` 삭제 — 저축 서비스 몫 |

## API Integration

### 1. 공통 조건

| ID | 조건 |
|---|---|
| FR-16 | Swagger 갱신. 제거 경로 문서 0 |
| FR-20 · FR-21 | 유지 경로는 필드 추가만. 제거 · 이름 변경은 프론트 동시 |
| FR-22 | `period` 정정은 프론트(`FE-REQ-012`) 먼저, 서버 거부는 다음 |
| FR-23 | 응답 스냅샷 테스트 — overview 한 경로에 필드 계약 테스트(부분) |
| FR-38 | 검색 · 목표 응답에 확신 표현 · 목표주가 · 수익률 예측 0 |

### 2. 은퇴한 경로

- 온보딩 3스텝(`/api/onboarding/status` · `/api/app/onboarding/status`)은 은퇴. 도메인 선택 온보딩은 `FEATURE-015` FR-1 · `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4.

### 3. 남은 것

- FR-23 응답 스냅샷, 410 1주 로그 확인, 410 이후 처리(`SRV-REQ-007`).

### 4. 관련

- 선행 `SRV-REQ-008` · `SRV-REQ-007` · `DB-REQ-001`. 소비 `BFF-REQ-008` · `BFF-REQ-009`. 점검 `requirements/reports/checklists/SRV-REQ-009.md`.

## Changelog

- 구현: 410 경로는 `shared/presentation/goneMiddleware` `DORMANT_PATHS`, 살아 있는 라우터보다 먼저 마운트
- **2026-12-03**: 새 스펙 형식으로 다시 씀
- **2026-11-12**: S3b — 초대 규칙을 Kotlin identity 로 이전(`InviteAcceptanceSpec` 8), Express `auth` 삭제
- **2026-11-10**: F018(`ADR-011`) — 게스트 토큰(`auth/domain/errors.ts` · `auth.controller.ts`). 게스트는 사람 경로 401. `F018-public-market-guest-slice.md`
- **2026-11-09**: 시장 개요에 `moveCard`(F016)
- **2026-11-06**: S3a — 온보딩 상태 삭제(`7f2ba1ed`, `MONEY-S3a-identity-shell-slice.md`) · S2c — `/api/investment-notifications` 삭제(`MONEY-S2c-notification-slice.md`)
- **2026-11-03**: `/api/goals` 삭제(`d69c310e`)
- **2026-10-30**: 검색 구현 — FR-30 개정(`q` ≤ 30 · `limit` ≤ 30 · 400, 이전 `q` 50 · `limit` 최대 50 · 422 · `change24h`). `F000-asset-search-slice.md`
- **2026-10-30**: 차트 `period=week`(`143904c3`, `F004-chart-week-tab-slice.md`)
- **2026-10-28**: 모르는 종목 404(`ffc0732` · `f74c34f`, BFF 는 4xx 그대로 `BFF-REQ-025` FR-6) · 알림 소비처 `BFF-REQ-007` · 알림 1종(`3320883`, 목록 `messageCode` + `params` BREAKING, `size` 50) · `UnsupportedNotificationKindError` 422
- **2026-10-27**: 동면 410(`d344a50`, `F000-dormant-410`)
- **2026-09-21**: 시세 개요 기간 · 순서 동작(`candles:backfill`, `checklists/F000-market-table.md`). 갭 감사 D5 · D8 · B5 · B11 + `ADR-002` — FR-30~38, FR-12 알림 2종 → 1종
- **2026-09-18**: 차트 주기는 처음 `minute` · `day` 둘(`FE-REQ-010` FR-50 은 `week` · `month` 까지 적었으나 소비처가 없었다) · 요약 · `period` · 초대 2경로 · 제거 3경로 구현
