---
id: FE-REQ-012
feature: F000
area: fe
kind: API
title: "투자 > F000 정리 · 편집 API 정의 · 연동 — period 정정 · 동면 호출 제거"
priority: high
labels: [API 정의, API 연동, 투자, fe, api, fsd, cleanup, websocket]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F000 정리 · 편집에서 웹이 BFF 와 WebSocket 에 거는 호출 계약을 정의한다. 호출 목록과 그 화면 연동(조건 · 조회 방식 · 실패 처리 · 타입 · 문구)을 다룬다.

작업은 동면 호출 제거 · `period` 오타 정정 · 신규 호출 연결 · 문구 상수의 i18n 분리 넷이다. 웹은 BFF 응답의 뷰모델을 `packages/core` 타입 그대로 쓰고, 에러는 `shared/api` 가 `{ status, code, retriable }` 로 정규화하며 문장은 화면이 `code` 로 고른다.

---

## API Specs

### 로그인 · 토큰 갱신

- 로그인: 클라이언트 mutation. BFF 프록시.
- 토큰 갱신: `apiFetch` 가 401 에 자동으로 부른다.

```
POST /api/auth/login
POST /api/auth/refresh
```

### 실시간 테이블 · 차트 · 프리뷰

- 실시간 테이블: 서버 컴포넌트.
- 차트 프리뷰: 클라이언트(종목 전환).
- 심리 · 스마트머니: 클라이언트.
- 뉴스 프리뷰: 클라이언트.

```
GET /api/app/market/overview?...
GET /api/app/market/:symbol/chart?period=minute
GET /api/app/market-intelligence/:symbol/dashboard
GET /api/app/news?symbol=&limit=5
```

#### Query Parameter — 차트

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `period` | `ChartPeriod` | O | `minute` · `day` · `week`(3종 — `ChartPeriod.Minute` · `ChartPeriod.Day` · `ChartPeriod.Week`). 오타 `miniute` 는 서버가 422 로 거부한다 |

### 실시간 가격

- WebSocket `ws://…:4002`. 클라이언트 구독.
- 캔들 메시지(`type: "candle"`)를 차트에 반영한다.

### 관심 종목 · 포트폴리오 · 알림

- 관심 종목: 서버 컴포넌트 + mutation.
- 홈 "주식" 섹션: 서버 컴포넌트.
- 알림: 서버 컴포넌트. `kind` 1종(개정 2026-09-21).

```
GET /api/app/watchlist
GET /api/app/portfolio/summary
GET /api/app/alerts?limit=20
```

### 초대

- 초대 확인: 클라이언트(디바운스).
- 초대 수락: mutation.

```
GET /api/app/onboarding/invite/check?code
POST /api/app/onboarding/invite
```

### 목표 저장

- mutation. 본문은 금액 · 수량 판별 유니온(`goalType` 판별자).

```
POST /api/goals
```

#### Error

| 코드 | 경우 |
|---|---|
| `GOAL_TARGET_INVALID` | 서버 422 — 금액 · 수량 택일 위반 |
| `GOAL_QUANTITY_NO_SAVINGS` | 서버 422 — 수량 목표에 금액 적립 |

### 종목 검색 (2026-09-21)

- 클라이언트(디바운스 · 취소). 로그인일 때만 부른다.

```
GET /api/app/search?q=&assetType=&limit=20
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `q` | string | O | 검색어. 쿼리 키에 포함 |
| `assetType` | string | X | 자산군 필터. 쿼리 키에 포함 |
| `limit` | number | X | 20 |

### 뉴스 북마크 (2026-09-21)

- 목록: 클라이언트(관심 종목 탭 블록). 인증 필수.
- 토글: mutation. 인증 필수.

```
GET /api/app/news/bookmarks?page=&limit=10
POST /api/app/news/:id/bookmark
DELETE /api/app/news/:id/bookmark
```

### 구독 정책

- 구독 정책 `limit=100` 을 바꾸지 않는다(FR-21).

---

## API Integration

### 1. 요청 조건

| 호출 | 조건 |
|---|---|
| 시세 WS | 클라이언트 컴포넌트에서만 구독한다. 서버 컴포넌트에서 소켓을 열지 않는다(FR-20) |
| 검색 · 북마크 | 인증 필수 경로다. 로그인 전에는 호출하지 않는다(401 을 만들지 않는다)(FR-65, D5 · D8) |
| 검색 훅 | 쿼리 키에 `q` · `assetType` 을 포함하고 `staleTime` 30s. `AbortSignal` 연결(FR-60, D8) |
| 뉴스 조회 | 종목 전환 시 재조회(FR-30) |
| 초대 확인 | 클라이언트 + 디바운스 300ms(FR-34) |
| 초대 수락 · 북마크 토글 | mutation. 재시도 0회(FR-35 · FR-64) |
| 배포 순서 | 프론트가 먼저 배포된다. 그 뒤 서버가 오타를 422 로 거부한다. 순서를 뒤집으면 차트가 깨진다(FR-3) |

### 2. 응답 → 화면 매핑

| 호출 | 화면 | 방식 |
|---|---|---|
| `POST /api/auth/login` | 로그인 | 클라이언트 mutation |
| `POST /api/auth/refresh` | — | `apiFetch` 가 401 에 자동으로 |
| `GET /api/app/market/overview?...` | 실시간 테이블 | 서버 컴포넌트 |
| WebSocket `ws://…:4002` | 실시간 가격 | 클라이언트 구독 |
| `GET /api/app/market/:symbol/chart?period=minute` | 차트 프리뷰 | 클라이언트(종목 전환) |
| `GET /api/app/market-intelligence/:symbol/dashboard` | 심리 · 스마트머니 | 클라이언트 |
| `GET /api/app/news?symbol=&limit=5` | 뉴스 프리뷰 | 클라이언트 |
| `GET /api/app/watchlist` | 관심 종목 | 서버 컴포넌트 + mutation |
| `GET /api/app/portfolio/summary` | 홈 "주식" 섹션 | 서버 컴포넌트 |
| `GET /api/app/alerts?limit=20` | 알림 | 서버 컴포넌트 |
| `GET /api/app/onboarding/invite/check?code` | 초대 확인 | 클라이언트(디바운스) |
| `POST /api/app/onboarding/invite` | 초대 수락 | mutation |
| `POST /api/goals` | 목표 저장 | mutation |
| `GET /api/app/search?q=&assetType=&limit=20` | 종목 검색 | 클라이언트(디바운스 · 취소) |
| `GET /api/app/news/bookmarks?page=&limit=10` | 북마크한 뉴스 | 클라이언트(관심 종목 탭 블록) |
| `POST` · `DELETE /api/app/news/:id/bookmark` | ☆ 토글 | mutation |

### 3. 조회 동작

| 항목 | 동작 |
|---|---|
| `period` 정정 | `period=miniute` → `period=minute`(FR-1). 유효값은 enum 으로만 URL 에 쓴다. `ChartPeriod` 는 서버가 가진 값(`minute` · `day` · `week`)만 `entities/market/model` 에 둔다(도메인 값 — `fsd-shared.md` 도메인 무관 원칙). 문자열 리터럴을 URL 에 박지 않는다(FR-2). `month` 는 서버가 열 때 한 줄씩 |
| 관심 종목 | 조회는 서버 컴포넌트, 추가 / 제거는 `features/toggle-watchlist` 의 mutation(FR-31) |
| `portfolio/summary` | 서버 컴포넌트에서 조회(FR-32) |
| 뉴스 | 조회 훅은 `entities/news/api/`(FR-30). 북마크 조회는 `entities/news/api/`, 토글은 `features/toggle-news-bookmark/api/`(FR-64) |
| 검색 | 조회라 `entities/market/api` `useAssetSearch`(`fsd-entities.md` "api 는 조회만"). `search-asset` 은 검색어 상태(주소 `?q=` · 디바운스 · 최근 검색)만(FR-60) |
| 무효화 | watchlist · search 성공 무효화 대상은 `watchlist` · `search` 쿼리 키 둘 다(FR-62) |
| 목표 저장 | `POST /api/goals` 가 실제로 연결되는지 검증한다. 끊겨 있으면 잇는다(FR-36, Should) |
| 목표 본문 | 금액 · 수량 판별 유니온(`goalType` 판별자). 서버 422 코드(`GOAL_TARGET_INVALID` · `GOAL_QUANTITY_NO_SAVINGS`)를 i18n 키로 매핑(FR-66, Should) |
| WS 수신 | `@repo/ui/useThrottle` 로 조절한다. 초당 수십 회 setState 금지(FR-22) |
| WS 마지막 수신 시각 | 상태에 저장한다(`FE-REQ-011` FR-10)(FR-23) |
| WS 해제 | 언마운트 시 구독을 해제한다. 유령 구독 0건(FR-24) |
| WS 재연결 | 재연결 로직을 두고 끊김 상태를 화면에 표시한다(FR-25) |
| WS 캔들 | 캔들 메시지(`type: "candle"`)를 차트에 반영한다. 기존 동작 유지(FR-26) |

### 4. Empty / Error

| 대상 | 동작 |
|---|---|
| 동면 호출 | 미션 · 포인트 · 업적 · 피드 · 대시보드 · 랭킹 호출과 훅 · 쿼리 키를 전부 제거한다(FR-10). `POST /api/auth/register` · `PATCH /api/users/password` · `DELETE /api/users/account` 호출을 제거한다(FR-11). 제거된 쿼리 키를 `queryKeys.ts` 에서도 지운다(FR-13) |
| 410 | 410 응답을 받는 코드가 0건이어야 한다. BFF 410 로그로 1주 검증(FR-12). 410 을 받으면 개발 환경에서 콘솔 경고를 낸다(FR-43, Should) |
| 에러 정규화 | `shared/api` 가 에러를 `{ status, code, retriable }` 로 정규화한다. `retriable` = 5xx · 408(429 는 `false` — `Retry-After`). 슬라이스별 에러 클래스 금지(FR-41, 2026-10-28) |
| `409 TRACKED_ASSET_LIMIT` | `features/toggle-watchlist` 가 정규화된 에러 코드(`{ status: 409, code, retriable: false }`)로 구분한다(`isTrackedLimitError` — `ApiError` 하나로 판정). 문구는 슬라이스 문구 `entities/market/model/messages.ts`(FR-61, D8) |
| 문구 | `HTTP_ERROR_MESSAGE` · `TOAST_MESSAGES` · `ERROR_MESSAGE` 를 `@repo/core/http` 에 두고 `shared/i18n` 이 재수출한다(FR-40). 문구 매핑은 `shared/i18n` 이 한다. `shared/api` 가 문장을 만들지 않는다(FR-42). 서버 에러 원문을 화면에 노출하지 않는다(FR-44) |

### 5. 배치

| 위치 | 내용 |
|---|---|
| `shared/api` | `apiFetch` · 에러 정규화 · `ApiError`(`@repo/core/http`) |
| `entities/market/model` | `ChartPeriod` enum · 관심 종목 단일 소스 |
| `entities/market/api` | `useAssetSearch` 조회 |
| `entities/news/api/` | 뉴스 · 북마크 조회 훅(FR-30 · FR-64) |
| `features/toggle-watchlist` · `features/toggle-news-bookmark/api/` | mutation |
| `packages/core` | 뷰모델 · WS 메시지 타입. 프론트 재정의 0건(FR-50 · FR-53). WS 메시지 타입은 BFF `types/websocket.types.ts` 가 소유한 계약이다 |

### 6. 타입

| 항목 | 규칙 |
|---|---|
| 뉴스 뷰모델(FR-63) | `sentiment` · `symbols` · `isBookmarked?` 를 추가한다. `sentiment` 는 enum 으로(FR-51) (기본안 — 감사 문서 B11) |
| enum(FR-51) | `period` · `assetType` · `alertKind` · `newsSentiment`(2026-09-21)를 `enum` 으로. 리터럴 union 금지. `alertKind` 는 1종 |
| `any`(FR-52) | 0건 |

### 7. 검증

| 항목 | 기준 |
|---|---|
| `period` | `grep -rn "miniute" apps/` = 0(FR-4). `period=minute` 요청 200. 1주 탭 `period=week`(`ChartPeriod.Week`) 200(2026-10-30 실화면, F004 슬라이스 19) |
| 동면 호출 | BFF 410 로그 1주 검증 결과 잔여 호출 0 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: 규칙 `api-convention.md` · `microfrontend.md`. `event-bus.md` 는 제거 대상이었고 지금 없다. `PreviewChart` 는 SVG — "언마운트 때 `remove()`" 대신 구독 · 리스너 해제
  - 구현: FR-61 원문은 `409` + `code: 'TRACKED_ASSET_LIMIT'` 을 정규화된 에러 코드로 구분. 알림은 `GET /api/app/alerts` 의 `kind` 1종. FR-4 검증 명령 `grep -rn "miniute"`
  - 구현: 뷰모델 한 벌화(FR-50)는 이 REQ 가 주인 — 다른 문서 · 코드 주석이 `FE-REQ-024` 로 가리키던 것을 2026-10-29 바로잡았다
  - 확인(수용 기준): `period` 유효값 enum · `period=minute` 200 · 동면 API 호출 · 훅 · 쿼리 키 0 · `register` · `password` · `account` 호출 0 · WS 구독이 클라이언트 컴포넌트에서만 · `limit=100` 유지 · WS throttle · 언마운트 시 구독 해제 · 끊김 표시 + 재연결 · 캔들 반영 · 뉴스 종목 전환 재조회 · 관심 종목 서버 컴포넌트 조회 + mutation · `portfolio/summary` 서버 컴포넌트 · `invite/check` 디바운스(5회 → 1회) · `invite/accept` 재시도 없음 · 목표 저장 `POST /api/goals` 연결(E2E 1건) · 문구 상수 `shared/i18n` · `constants/api.ts` 0건 · 에러 정규화 · `410` 개발 콘솔 경고 · 서버 에러 원문 0 · 뷰모델 · WS 타입 `packages/core` · 리터럴 union 0 · `any` 0
  - 확인(수용 기준 2026-09-21): 검색 요청 디바운스 · 취소 + 쿼리 키 `q` · `409 TRACKED_ASSET_LIMIT` 정규화 코드 · ★ 성공 시 `watchlist` · `search` 함께 무효화 · 뉴스 타입 `sentiment`(enum) · `symbols` · `isBookmarked?` · 북마크 mutation 재시도 0 + 로그인 전 북마크 · 검색 호출 0 · 목표 생성 본문 판별 유니온 + 422 코드 i18n 매핑
  - 배경: 선행 `BFF-REQ-008`(계약) · `FE-REQ-009`(FSD). 순서: FR-1~4 는 서버보다 먼저 배포
  - 결정 대기(Open Questions): WS 메시지 타입을 `packages/core` 에 두면 BFF 가 그 패키지를 참조해야 한다(BFF 가 `salt-microFe` workspace 밖 — `BFF-REQ-006` Open Question 과 같은 문제) · 목표 저장이 실제로 끊겨 있는지(검증이 먼저, 끊겨 있으면 FR-36 이 Must 로) · `410` 콘솔 경고를 프로덕션에서도 낼지(개발만이 기본안)
  - 정정(2026-10-29 전수 조사): "현재 `constants/api.ts`" 는 없다 · 규칙 `event-bus.md` 는 없다
  - 정정(2026-11-06 서버 S3a, 루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`): 온보딩 3스텝(초대 → 첫 보유 기록/계좌 → 적립 · 목표)과 그 계약(`/api/onboarding/status` · `/api/app/onboarding/status` · 단계 키 `link_account` · `first_holding` · `set_plan` · 건너뛰기)은 은퇴. 도메인 선택(모으기 · 쓰는 돈 · 투자) → 고른 도메인 첫 기록 하나 → 끝(`FEATURE-015` FR-1 · `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4). 은퇴한 호출: `GET /api/app/onboarding/status`(온보딩 상태 — 서버 컴포넌트) · FR-33(`onboarding/status` 를 서버 컴포넌트에서 조회, 미완료면 홈 대신 온보딩 렌더)
  - 이전 값: FR-2 는 유효값 4종(`minute` · `day` · `week` · `month`)을 `shared/config` 의 enum 으로 정의였다(2026-10-28 서버가 가진 2종만 `entities/market/model` 으로, 2026-10-30 `week` 추가로 3종). FR-40 은 `shared/i18n` 으로 옮김이었다(2026-10-28 재수출로 갈음 — 옮기면 RN(`@repo/core` 소비자)이 잃는다). FR-60 은 `features/search-asset/api/` 였다(2026-10-30 구현 개정). FR-61 문구는 `shared/i18n` 이었다(2026-10-30 슬라이스 문구로 — `i18n-policy`)
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
- **2026-11-19**: F003 v2 순서 3(`feat/f003-v2-s3-plan-screen`, 루트 `F003-v2-s3-plan-screen-slice.md`)이 이 REQ 의 파일을 걸침 — BFF 오류 봉투에 입력 경계 칸이 붙는다(더하기만) — 웹 `ApiError` 는 그대로 `code` 만 읽는다. 이 REQ 의 FR 은 그대로
- **2026-11-17**: **F017 v4 순서 6 — 화면 정리**(`feat/f017-v4-s6-screen-cleanup`, 파일만 걸침) — 심리 · 스마트 머니 응답 타입을 지움(소비처 0 — F017 v4 순서 6 · `FE-REQ-064` FR-12)
- **2026-11-12**: F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — `NewsPreviewItem` 에 `tag`(선택 — 측정 태그). 에러 정규화 · 호출 경로는 그대로
- **2026-11-10**: 타입 — `SearchSector` · `SearchIndex` · `SearchNews` · `SearchGroups` · `RisingSectors` · `SearchRelatedTarget` · `SearchRelated`(BFF `BFF-REQ-054` 계약) · `marketApi` 세 조회 · 쿼리 키 셋 · 훅 `useSearchExtras.ts`(`19539c95`)
- **2026-11-09**: `MarketOverviewItem.moveCard?` — 서버 판정 칸(F016 단계 C)
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 파일만 걸침 — `web-shared/src/api/index.ts` 머리 주석 한 줄(토큰은 호출하는 쪽이 붙이지 않는다)(`721063fc`). `ApiError` 무변경
- **2026-11-02**: MONEY-F1 전수 점검 — `0440a654` — BFF 가 시간 초과를 504 `UPSTREAM_TIMEOUT` 으로 준다(전 500). `ApiError` retriable(5xx) 판정 그대로 — 화면 재시도 동작 무변경. 프론트에 500 숫자 의존 0
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 4개(경로 이동 내용 무변경 2 · 수정 2 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): 파일만 걸침 — `entities/market/model/types.ts`(이 REQ 가 머리 주석 주인) — `MarketSummaryItem` 의 `logoUrl` · 고가 · 저가 · 거래대금 null 허용 · `kind?` · 열거 `SummaryChangeBasis` · `SummaryItemKind`
- **2026-10-30**: F004 슬라이스 19 차트 1주 탭(`52d6c1ee`) — FR-2 개정: `ChartPeriod.Week`(3종). URL 은 여전히 enum 으로만(`endpoints.ts` 무변경). 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-30**: D-2절 구현 — FR-60 **개정**(조회 훅은 `entities/market/api` `useAssetSearch`, 키에 `q` · 자산군) · FR-61 `isTrackedLimitError` · FR-62 무효화 둘 · FR-65 로그인 전 호출 없음(`enabled`) — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-28**: **A절 FR-2 · E절 FR-41~44 구현**(`F000-api-error-normalize`). `ApiError` · `readApiError` · `retryWhileRetriable` — 슬라이스 에러 클래스 9개 삭제, 코치 훅 10곳 · 국내 쿼리 · 전역 기본값의 재시도 판정을 하나로(전역이 4xx 를 두 번 더 부르던 것 수정 · 429 재시도 중단). `apiFetch` 410 개발 경고. 개정: FR-2(2종 · `entities/market/model`) · FR-40(재수출로 갈음) · FR-41(`retriable` 정의). 근거 `requirements/reports/checklists/FE-REQ-012.md` 2026-10-28 절
- **2026-10-28**: **후속 — 미검증 전부 닫음.** `ApiError` 를 `@repo/core/http` 로 옮기고 단위 17건(`2ff2ae6`) · 운영 빌드 재시도 실측 · 로그인 · 거래 기록 오류 문구 실화면 · 서버 차트 404(`f74c34f`) · BFF `AppError.code`(`3f38160`)
- **2026-10-27**: F011 슬라이스 6b(호가 · 시간외) — 엔드포인트 1개 추가(`krOrderbook`) · 국내 시세 응답에 `afterHours` 추가만 — 기존 호출 계약 무변경
- **2026-10-26**: F011 슬라이스 6(국내 지수 · 투자자 순매수) — 엔드포인트 2개 추가(`krIndices` · `krInvestors`) — 기존 호출 계약 무변경
- **2026-09-23**: **MSW 목 전부 제거.** 목표 요약 · 목록을 BFF `/api/goals/statistics` · `/api/goals` 로, 지출 분석(`/api/v1/investments/preview`)은 서버에 데이터가 없어 삭제. 공개 시세 서버 조회(SEO · sitemap)를 `pages/investment-detail/api` 에 추가
- **2026-09-21**: **스토리보드 갭 감사 반영.** 호출 배치에 검색 · 북마크 목록 · 북마크 토글 추가, 알림 `kind` 1종 표시. 신규 D-2절 FR-60~66(검색 훅 · `409 TRACKED_ASSET_LIMIT` 정규화 · 무효화 · 뉴스 필드 · 북마크 훅 · 인증 전 호출 금지 · 목표 판별 유니온). FR-51 에 `newsSentiment` enum. 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
- **2026-09-21**: **WS 절(C)을 구현하고 `in-progress` 로 옮겼다.** 닫힌 것: FR-24(참조 카운트 구독 — 언마운트 시 `unsubscribe`·`unsubscribe_candle` 전송, 브라우저 실측) · FR-25(재연결 3s→30s 백오프 + 끊김 표시) · FR-26(캔들 동작 유지). FR-21(`limit=100`)은 건드리지 않았다. **남은 것**: A·B·D·E·F절과 FR-22(`useThrottle` — 이미 rAF 로 묶여 있어 필요성부터 판정) · FR-23. 근거: `requirements/reports/checklists/F000-realtime-reliability.md`
