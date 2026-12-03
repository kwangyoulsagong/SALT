---
id: SRV-REQ-006
area: srv
kind: ARCH
title: "서버 > DDD 전환 구조 정의"
priority: critical
labels: [구조 정의, architecture, ddd, refactoring, layer-check, migration]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

`src/modules/{domain}/{routes,controller,service,dto}`를 **Bounded Context 우선 DDD 4층**으로 바꾸는 구조를 정의한다.

컨텍스트 이름은 프론트 FSD 슬라이스와 같게 하고, 레이어 위반은 쓰기 시점에 훅이 막는다. 컨텍스트 목록은 `server-architecture.md` §2 레지스트리다.

## Requirements

### 컨텍스트 구성

| ID | 요구사항 |
|---|---|
| FR-1 | `src/{context}/{domain,application,infrastructure,presentation}` |
| FR-2 | `src/shared/{domain,infrastructure,presentation,config,lib}` (`src/config` · `src/middleware` · `src/utils` 이관) |
| FR-3 | 조합 컨텍스트는 Aggregate 없이 `application`(+`presentation`)만. `homebriefing`은 F006 `SRV-REQ-029`로 넘겼고 `onboarding`은 은퇴 |
| FR-4 | 밖으로 열리는 것은 `{context}/application/api/index.ts`뿐 |
| FR-5 | `src/workers`는 스케줄과 락만. 유스케이스를 부른다 |

### 레이어 규칙 강제

| ID | 요구사항 |
|---|---|
| FR-10 | `.claude/hooks/layer-check.mjs`가 Edit/Write 직전 exit 2로 차단. 규칙 표 `layer-rules.cjs` |
| FR-11 | 차단: `domain` → 상위 · 타 컨텍스트 · `@prisma/client` · `express` · `zod`, `application` → `infrastructure`, `presentation` → `infrastructure` · 타 컨텍스트, `shared` → 컨텍스트, 컨텍스트 → 타 컨텍스트(`application/api` 제외) |
| FR-12 | ESLint(`eslint.config.mjs`)는 `layer-rules.cjs`의 `checkImport`를 부르는 커스텀 규칙. 판정은 한 곳 |
| FR-13 | 레지스트리에 없는 컨텍스트 디렉터리 생성 차단 |

### Shared Kernel

| ID | 요구사항 |
|---|---|
| FR-20 | `Money`: `Decimal` 기반 · 통화 태그 · `plus` / `times`. `toKrwInteger()`는 응답 직전 1회 |
| FR-21 | `Quantity`(8자리) · `UserId` · `Symbol`(대문자) · `AssetType` · `KstDate` |
| FR-22 | `DomainError` + `ErrorKind`(`NOT_FOUND` · `CONFLICT` · `INVALID` · `BLOCKED` · `FORBIDDEN` 등, 이후 추가는 `ddd-shared.md`). 선택 `details`는 응답 본문 최상위 |
| FR-23 | `Degraded`(이유 코드 배열) |
| FR-24 | `shared/infrastructure`: Prisma 단일 인스턴스 · HTTP 팩토리 · 인프로세스 이벤트 버스 · cron |

### 이관

| ID | 요구사항 |
|---|---|
| FR-30 | `shared`를 먼저 세운다 |
| FR-31 | 신규 컨텍스트(`ledger` · `invoice` · `tax` · `plan` · `indicator` · `fx` · `device`)는 각 기능 REQ가 만든다 |
| FR-32 | `coach`로 통합: `investment-insight/ai-coach` + `signal-performance` + `profit-plan` + `behavior-coach` + `trade-preflight` + `behavior-analysis` |
| FR-32a | 선행: `portfolio` · `market` · `news`의 `application/api` |
| FR-32b | 선행: 손절 · 익절, 손익비 · 비중, 점수 엔진의 특성화 테스트 |
| FR-33 | 이어 `portfolio` · `market` · `auth` · `goal` · `news` · `notification`. 남은 `modules/goals` · `investment-insight` · `user` 이관은 `SRV-REQ-007` FR-15 |
| FR-34 | 동면 모듈(`mission` · `feed` · `dashboard` · `insight-ranking`)은 옮기지 않고 route만 끈다 |
| FR-35 | HTTP 경로 유지: `/api/investment` · `/api/portfolio` · `/api/ai-coach` · `/api/profit-plan` · `/api/signal-performance` · `/api/trade-preflight` · `/api/behavior-coach`. 변경은 BFF 계약과 함께, 프론트 먼저 |
| FR-36 · FR-37 | 컨텍스트 단위 커밋. 옛 경로 re-export 껍데기는 완성 후 삭제 |

### 유스케이스

| ID | 요구사항 |
|---|---|
| FR-40 · FR-41 | `application`은 동사 이름(`RecalculateHoldings` · `GetPositionSummary` · `RecordTransaction`). God 서비스를 쪼갠다 |
| FR-42 | `prisma.$transaction`은 `application`만. 외부 I/O를 트랜잭션에 넣지 않는다 |
| FR-43 | 조회는 `domain`의 `*Projection` Port. 목록 · 집계에 Aggregate를 로드하지 않는다 |
| FR-44 | `payload` JSON 조건 쿼리 신규 0. `InvestmentInsight.kind` 컬럼 승격(`DB-REQ-017`) |

### 비기능

| 항목 | 기준 |
|---|---|
| 동작 동일성 | 순수 계산 특성화 테스트(DB가 비어 있어 스냅샷은 검증이 안 됨) |
| 성능 | 이관 전후 `performance-server.md` 예산 측정 |
| 빌드 · 데이터 | 커밋마다 `npm run build`. 스키마 변경 없음(`DB-REQ-*` 몫) |

### 검증

- 위반 6종이 exit 2(케이스 6개). `grep -rn "@prisma/client" src/*/domain` = 0, `express|zod`도 0, `application` → `infrastructure` import 0
- `toKrwInteger()`는 `presentation`에서만, `prisma.$transaction`은 `application`에서만
- 최상위에 컨텍스트와 `shared`만(동면 `modules/` 예외)은 `SRV-REQ-007` FR-15까지 미충족

### 선택한 구조

| 후보 | 버린 / 고른 이유 |
|---|---|
| A 현재 유지 | God 서비스 · 경계 · 트랜잭션 · JSON 조건 문제가 그대로 |
| B 모듈 안 레이어 | 모듈 간 경계를 못 막아 순환이 생긴다 |
| **C 컨텍스트 우선 DDD** | FSD와 이름 1:1 · `Money` 자리 · 조합 컨텍스트로 부분 실패 설계 |
| D 전역 레이어 헥사고날 | 도메인이 레이어에 흩어지고 FSD와 이름 축이 안 맞는다 |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 전환 이유: `src/modules` 18개 도메인의 God 서비스(`investment-insight/` 12파일), `profit-plan.service.ts` 의 `Float` 산술(`currentPrice * 0.94`), `behavior-coach` 의 직접 import, 트랜잭션 경계 없음, `payload.kind` JSON 필터
  - 당시 열린 질문: `Float` 원장 승격 시점(`DB-REQ-007`), `investment-insight` 분배, DI 방식, 조합 엔드포인트
- **2026-12-02**: `pacer.ts` `slowDown(startedAt)` · 선택 `adaptive`(`SRV-REQ-071`). 파일만 걸침 `news.test.ts` `coinNames`(`SRV-REQ-072`)
- **2026-11-20**: 시세 등락 기준 정정(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`) — "24시간" → "전일 대비 · 당일". 계약 변화 0
- **2026-11-18**: `pacer.ts` 나이 들이기(`agingMs`, `SRV-REQ-057` FR-9)
- **2026-11-16**: `news.test.ts` 조립 `gap`(`SRV-REQ-057` FR-8)
- **2026-11-14**: `news.test.ts` 조립 `aiBody`(`SRV-REQ-058`)
- **2026-11-11**: `pacer.ts` `pauseUntil` · `maxInFlight`(`SRV-REQ-057` FR-3)
- **2026-11-10**: `upsertCandles` 를 한 문장 `INSERT … ON CONFLICT` 로(`DB-REQ-017` `c602e97c`)
- **2026-11-09**: 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068`) — `news` 테스트 `findHead` · `body`
- **2026-11-06**: 서버 S3a — 훅 레지스트리에서 `onboarding` · `notification` 은퇴(`81b418c4`, `MONEY-S3a-identity-shell`)
- **2026-11-04**: lint `no-restricted-syntax` 로 DB 오류 코드 분기 차단(`DEV-001` FR-3)
- **2026-11-02**: `shared/lib/josa.ts`(`es-hangul`) 추가. `F008-explain-citations-slice.md`
- **2026-10-30**: `DomainError` `details`(`36368363`, `F000-asset-search-slice.md`) · `ExchangeQuotePort.weeklyCandles`, 캔들 404 → `UnknownMarketSymbolError`(`F004-chart-week-tab-slice.md`)
- **2026-10-29**: 전수 조사 — FR-3 · FR-33 정정
- **2026-10-28**: 캔들 404 → `UnknownMarketSymbolError`(`f74c34f`)
- **2026-09-18**: FR-32(`coach` 통합) 닫힘. 회고 `requirements/reports/retrospects/SRV-REQ-006.md`
- **2026-09-11**: 구현 후 정정(`ledger` 는 `DB-REQ-005`~`008` · `SRV-REQ-012`~`015`, `tax` 는 `SRV-REQ-016`~`019` 몫) — FR-12(`no-restricted-imports` → 커스텀 규칙, 프론트 `FE-REQ-009` FR-21 과 같은 방식) · FR-22(`FORBIDDEN` 추가, 남의 거래 403) · FR-31(각 기능 REQ 로) · FR-32(선행 FR-32a · 32b) · 동작 동일성(특성화 테스트). 동시 진행 `FE-REQ-009`, 후속 `SRV-REQ-007`
