---
id: SRV-REQ-011
feature: F000
area: srv
kind: PERF
title: "투자 · 뉴스 > F000 정리·편집 서버 성능 정의 — 시장 개요 유지 · 검색 · 북마크"
priority: medium
labels: [스키마 정의, 투자, performance, budget, cleanup-effect, worker]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F000 서버 성능 예산과 유지 기준을 정의한다. F000 은 신규 계산이 없어 성능 요구가 가볍고, 변경 금지 목록(시장 개요)의 성능 유지와 검색 · 추적 · 북마크 · 목표 수량 응답의 조회 횟수 고정이 중심이다.

시장 개요(`market/overview`)는 완성도가 가장 높은 화면의 데이터원이라 이관 중 나빠지면 안 된다. 사용자별 판정(`isTracked` · `isHeld` · `isBookmarked` · `currentQuantity`)은 결과 행 수와 무관하게 요청당 고정 횟수로 조회한다.

## Data Definition

### 예산

| 작업 | 예산 | 비고 |
|---|---|---|
| `POST /api/auth/invite/accept` | 500ms | 비밀번호 해싱 포함 |
| `GET /api/auth/invite/check` | 50ms | 유니크 인덱스 |
| `POST /api/auth/login` | 500ms | 해싱 |
| `GET /api/investment/market/overview` (`limit=100`) | 300ms | 변경 금지 — 현재 성능을 유지한다 |
| `GET /api/investment/watchlist` | 150ms | 현재가 포함 |
| `GET /api/investment/crypto/:symbol/chart?period=minute` | 200ms | 5분봉 30개 |
| `GET /api/news?symbol=&limit=5` | 100ms | |
| `GET /api/portfolio/summary` | 200ms | Projection |
| `GET /api/investment-notifications` | 100ms | |
| 410 응답 | 10ms | 핸들러만 |
| `GET /api/investment/search` | 150ms | 검색 쿼리 30ms + 관심 · 보유 집합 1회씩 |
| `POST /api/investment/watchlist` 상한 판정 포함 | 150ms | count 1회 + `HoldingProbe` 1회 |
| `GET /api/news` · `isBookmarked` 포함 | 120ms | 북마크 `IN (...)` 1회 추가 |
| `GET /api/news/bookmarks` | 100ms | 사용자당 수십 행 |
| `POST` · `DELETE` 북마크 | 100ms | |
| `GET /api/goals` 수량 진행률 포함 | 150ms | 보유 1회 조회로 전 목표 계산 |

초대 · 로그인은 Kotlin `identity`, 알림은 Kotlin `notification` 으로 옮겼고(S2c · S3a), 옛 3스텝 온보딩 조회 `GET /api/onboarding/status` 는 은퇴했다(`SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4).

### 변경 금지 목록의 성능 유지

| 항목 | 요구 |
|---|---|
| 개수 (FR-3) | `limit=100`을 유지한다. 기본 100(`market/application/ReadMarketData.ts`). 페이징으로 바꾸지 않는다 |
| 인덱스 (FR-4) | `MarketAsset` 인덱스(`isActive`·`tradeValue24h`·`change24h`·`currentPrice`·`priceUpdatedAt`) 다섯을 그대로 둔다(`schema.prisma`) |

### 뉴스

| 항목 | 요구 |
|---|---|
| 심볼 인덱스 (FR-30) | 심볼별 뉴스 조회가 `NewsArticle @@index([symbols])`(GIN 배열)를 탄다(`symbols has`). `EXPLAIN`에 `Seq Scan` 0건 |
| 목록 (FR-31) | 뉴스 목록에 `content`(전문)를 담지 않는다. 목록과 본문을 분리한다(`news/infrastructure/PrismaArticleRepository.ts`) |

### 검색 · 추적 · 북마크 · 목표 수량

| 항목 | 요구 |
|---|---|
| 조회 횟수 (FR-60) | 검색 · 뉴스 · 목표 응답의 사용자별 판정(`isTracked` · `isHeld` · `isBookmarked` · `currentQuantity`)이 요청당 고정 횟수 조회다. 결과 행 수에 비례하는 쿼리 0건(D8 · D5 · 기본안 B5) |
| 검색 p95 (FR-61) | 검색 p95 를 기록한다. 150ms 를 넘으면 `pg_trgm` 인덱스를 측정 근거와 함께 제안한다(`DB-REQ-004` FR-40) |
| 로그 (FR-62) | 검색어 · 북마크 대상을 로그에 남기지 않는다. 측정은 건수 · 지연만 |
| 캐시 (FR-63) | 검색 결과를 캐시하지 않는다. `isTracked` 가 사용자 · 시점마다 다르다 |

### 관측성

| 항목 | 요구 |
|---|---|
| 수정 기록 (FR-52) | 성능 수정 커밋에 before/after 수치를 남긴다(슬라이스 실측 표에 전후) |

### 확인 기준

| 항목 | 확인 |
|---|---|
| 시장 개요 | `market/overview` 가 Projection 으로 조회된다 · `MarketAsset` 인덱스 5개가 있다 · `limit=100` 유지 |
| 뉴스 | 심볼별 뉴스 `EXPLAIN` 에 `Seq Scan` 0건 · 목록 응답에 `content` 0건 |
| 검색 · 판정 | 사용자별 판정이 N+1 없이 고정 횟수(쿼리 로그) · 검색 p95 < 150ms · 로그에 검색어 · 북마크 대상 0건 |

### 선후 관계

- 선행: `SRV-REQ-008`~`010` · `DB-REQ-004`(F000 DB 성능).
- 규칙: `performance-server.md` · `performance-database.md`.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경: 2026-11-19 정리 때 루트 `requirements/specs/done/WEB-perf-req-close-slice.md`(브랜치 `feat/web-perf-close`)가 FR 마다 코드 · 규칙으로 대조했다. F000 정리는 2026-10-30 에 끝났다(루트 `F000-legacy-cleanup`) — "정리 전/후" 비교 FR 은 전 기준값을 더 얻을 수 없어 대체로 닫았다. 상시 정책 FR 은 `salt-server/.claude/rules/performance-database.md` 로 흡수됐다(규칙이 주인). 초대 · 인증은 Kotlin `identity`, 알림은 Kotlin `notification`(S2c · S3a)이다.
  - 대체로 본문에서 뺀 FR: FR-1 · 2 · 5(이관 전후 `market/overview` p95 · 바이트 단위 응답 · Aggregate 100개 로드 금지 — 이관 전후 비교 기준 없음, 정리는 시장 개요 경로 코드를 바꾸지 않았다 10-30) · FR-10 · FR-11 · FR-12 · FR-13 · FR-14(정리 전/후 기동 워커 수 · 상시 DB 커넥션 `pg_stat_activity` · `npm run build` 시간(빌드 산출물 24개 제거 효과) · 동면 route 제거로 줄어든 라우터 등록 수 · 측정값을 `requirements/reports/checklists/SRV-REQ-011.md` 에 남김 — 정리 전 기준값 없음 · 줄어든 워커 없음) · FR-20 · FR-21 · FR-22 · FR-23(같은 초대 코드 동시 사용을 조건부 UPDATE 또는 유니크로 막기(애플리케이션 락 없음) · 계정 수 `UserCountProbe` `COUNT(*)` · 비밀번호 해싱 비용 · `check` 엔드포인트 rate limit — Kotlin `identity`) · FR-32 · FR-33(알림 목록 `@@index([userId, isRead])` · `notification-cleanup.worker` 나눠 지우기 — 알림은 Kotlin, 옛 표 삭제 `20261106120000_drop_legacy_notification`) · FR-40 · FR-41 · FR-42(`AssetType` 확장이 모델 7종에 걸리는 락 시간은 `DB-REQ-004` 측정 · 마이그레이션 중 워커 중단과 재기동 순서 문서화 · 마이그레이션 후 `ANALYZE` — 확장 마이그레이션 실행 안 함 `DB-REQ-003`) · FR-50 · FR-51(측정: 엔드포인트별 p95 · 410 호출 수(1주) · 초대 시도 · 실패 수 · 워커 수 · 상시 커넥션 수 · 빌드 시간 / 410 로그 1주 수집, 잔여 호출 0건 — 동면 경로는 410 미들웨어가 첫 호출을 경고 로그로 남긴다 `shared/presentation/goneMiddleware.ts`, 1주 수집 대신 잔여 호출이 바로 보인다).
  - 2026-11-19 **정리 · done** — FR 대조. 충족: FR-3 · 4 · 30 · 31 · 52 · 60~63(검색 11~27ms · 판정 고정 횟수 · 검색어 로그 0 · 캐시 0, 10-30).
  - 2026-11-06 서버 S3a(루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`) 정정: 온보딩 3스텝(초대 → 첫 보유 기록/계좌 → 적립 · 목표)과 그 계약(`/api/onboarding/status` · `/api/app/onboarding/status` · 단계 키 `link_account` · `first_holding` · `set_plan` · 건너뛰기)은 은퇴했다. 온보딩은 도메인 선택(모으기 · 쓰는 돈 · 투자) → 고른 도메인 첫 기록 하나 → 끝(`FEATURE-015` FR-1). 예산 표의 `GET /api/onboarding/status`(150ms, ACL 2회) 행이 그 자리다.
  - 2026-10-29 전수 조사 정정: FR-10 · 11 — 서버 시세 잡은 지우지 않는다(`SRV-REQ-007` FR-2 정정, 루트 `F000-legacy-cleanup`). 서버 잡은 `market_assets`, BFF `price-updater.worker` 는 관심 목록 · 보유 가격을 써서 중복이 아니었다. 줄어들 워커가 없어 "`market-price-updater` 제거로 1개 감소" 기대값과 "워커 1개 감소 효과 기록" 이 사라졌다 — 측정은 정리 효과가 아니라 현재 값 기록으로. FR-20~23 초대 동시성(조건부 UPDATE · 유니크) · `check` rate limit(`auth.routes.ts`)은 `SRV-REQ-008` 이 구현 — 측정 FR 만 남음.
  - 열린 질문: bcrypt cost 값(사용자 ≤10명이면 높게 잡아도 부담이 없지만 500ms 예산을 넘지 않아야 함) · `invite/check` rate limit 기준(IP당 분당 N회, 사용자 ≤10명이면 매우 낮게 가능) · `NewsArticle.symbols` 배열 인덱스가 실제로 GIN인지 실측 필요(Prisma `@@index([symbols])` 가 배열에 만드는 인덱스).
  - 옛 수용 기준: `invite/accept`·`login` p95 < 500ms(측정값 기록) · 같은 초대 코드 동시 사용에서 하나만 성공 · 알림 목록이 인덱스를 탄다 · 410 로그 1주 수집 결과 잔여 호출 0건.
- **2026-11-19**: **정리 · done** — FR 대조(루트 `WEB-perf-req-close-slice.md`). 전후 비교 FR 대체, 초대 · 알림은 Kotlin 으로 대체, 시장 개요 · 뉴스 · 검색 FR 충족
- **2026-10-30**: FR-10 · 11 정정(머리 블록) — 서버 시세 잡 유지, 워커 감소 없음. 루트 `F000-legacy-cleanup`
- **2026-10-30**: `GET /api/investment/search` 실측 11~27ms(BFF 경유, 임시 사용자 · 국내 포함) — 예산 150ms 안. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: **스토리보드 갭 감사 반영.** 예산 6행(검색 · 상한 판정 · 뉴스 `isBookmarked` · 북마크 목록 · 토글 · 목표 수량 진행률)과 FR-60~63(판정 N+1 금지 · 검색 p95 · 검색어 로그 금지 · 검색 캐시 없음) 추가. 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
