---
id: DB-REQ-004
feature: F000
area: db
kind: PERF
title: "정리·편집 > DB 성능 정의 (마이그레이션 락 · 기존 인덱스 점검)"
priority: high
labels: [스키마 정의, 정리·편집, db, performance, migration-lock, index]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F000 마이그레이션이 일으키는 DB 성능 예산을 정의한다. 모델 7종에 걸친 `ALTER TYPE` 의 락 시간이 가장 큰 위험이고, 부수로 기존 인덱스가 앞으로 올 쿼리를 덮는지 본다.

F000 정리는 2026-10-30 에 끝났다. 위험 1 · 2 는 M2 · M5 를 실행하지 않기로 해 사라졌고, 검색 · 추적 판정 FR 은 충족됐다. 상시 정책은 `salt-server/.claude/rules/performance-database.md` 가 주인이다.

## Data Definition

### 예산

| 작업 | 예산 | 초과 시 |
|---|---|---|
| `AssetType` 확장 (M1, 값 추가) | 1s | 값 추가는 메타데이터 변경이다. 넘으면 다른 문제다 |
| `stock` → `kr_stock` 백필 (M2) | 10s | 배치로 나눈다 |
| `InviteCode` 생성 (M3) | 1s | |
| 모델 2 + enum 2 drop (M4) | 5s | |
| `AssetType` 값 제거 (M5, 타입 교체) | 10s | 컬럼 교체 방식으로 전환 |
| 마이그레이션 전체 (R1) | 30s | 서비스 중단 창 5분 안에 들어와야 한다 |
| `Goal` 수량 목표 (M6) | 1s | nullable 컬럼 추가 · NOT NULL 해제는 메타데이터. CHECK 검증이 `goals` 전체를 읽지만 사용자 ≤10명 |
| 종목 검색 쿼리 | 30ms | `MarketAsset` 이름 · 심볼 부분 일치 |
| 추적 상한 판정 | 10ms | `InvestmentWatchlist` 사용자별 count |

### M5 의 `ALTER TABLE ... TYPE`

`AssetType` 을 참조하는 모델이 7종이다: `InvestmentWatchlist` · `PortfolioTransaction` · `PortfolioHolding` · `MarketAsset` · `PriceHistory` · `TechnicalIndicator` · `InvestmentInsight`. 그중 누적 테이블 둘이 위험하다.

| 테이블 | 성질 | 위험 |
|---|---|---|
| `PriceHistory` | 심볼 × timeframe × timestamp. 일봉·분봉이 계속 쌓인다 | 가장 크다 |
| `TechnicalIndicator` | 동일 | 크다 |
| 나머지 5 | 사용자 ≤10명 규모 | 낮다 |

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 행 수 기록 (FR-1) | M5 실행 전 `PriceHistory` · `TechnicalIndicator` 의 `count(*)` 를 측정해 기록한다 | Must |
| 락 시간 측정 (FR-2) | 스테이징(또는 스냅샷 복원본)에서 M5 를 먼저 실행해 락 시간을 잰다 | Must |
| 컬럼 교체 (FR-3) | 락이 10초를 넘으면 새 컬럼 추가 → 배치 백필 → 컬럼 교체 → 구 컬럼 drop 으로 바꾼다 | Must |
| 락 종류 (FR-4) | `ALTER TABLE` 은 `ACCESS EXCLUSIVE` 락을 잡는다. 긴 트랜잭션이 도는 중에 실행하지 않는다 — 워커를 먼저 멈춘다 | Must |
| 워커 중단 (FR-5) | 마이그레이션 중 워커 6개를 멈춘다. 재기동 순서를 문서에 남긴다 | Must |

### M2 백필

`UPDATE ... SET asset_type = 'kr_stock' WHERE asset_type = 'stock'` 이 대상 row 가 많으면 긴 트랜잭션과 대량 죽은 튜플이 된다.

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 사전 측정 (FR-10) | M2 실행 전 각 테이블의 `stock` row 수를 잰다. 0건이면 no-op 이고 M5 를 R1 에 합칠 수 있다 | Must |
| 배치 (FR-11) | 대상이 10,000건을 넘으면 1,000건 단위로 나눈다 | Must |
| 통계 (FR-12) | 백필 후 `ANALYZE` 를 실행한다. 통계가 틀리면 이후 쿼리가 잘못된 계획을 탄다 | Must |

### 기존 인덱스가 앞으로 올 쿼리를 덮는가

F003 · F004 · F006(포지션)이 보유 기록을 읽는다(F001 · F002 는 `ADR-002` 로 빠졌다).

| 앞으로 올 쿼리 | 기존 인덱스 | 판정 |
|---|---|---|
| 기간 내 사용자 거래 전부 (거래 목록 · F006) | `PortfolioTransaction @@index([userId, transactionDate])` | 충분 |
| 심볼별 사용자 거래 (평단 미리보기 · F006) | `@@index([userId, assetType, symbol])` | 충분 |
| 심볼 일봉 구간 (관찰 구간 · 적중률 · F004) | `PriceHistory @@index([symbol, timeframe, timestamp])` | 충분 |
| 사용자 보유 전부 (포지션 · 추적 판정 `isHeld` · 수량 목표 진행률) | `PortfolioHolding @@index([userId])` | 충분 |
| 사용자 관심 종목 수 (추적 상한) | `InvestmentWatchlist @@index([userId, assetType])` | 충분 — 사용자당 ≤ 10행 |
| 종목 검색 | 없음 — `ILIKE '%q%'` 는 B-tree 를 못 탄다 | 당장 충분 — 활성 `MarketAsset` 이 수백 행이라 Seq Scan 이 30ms 안이다. 주식이 들어오면(Q2) 수만 행 → `pg_trgm` GIN 필요 |
| 사용자 북마크 목록 최신순 | `NewsBookmark @@index([userId])` | 충분 — 사용자당 수십 행. 정렬 인덱스를 추측으로 만들지 않는다(`DB-REQ-002` FR-40) |
| 사용자·타입별 인사이트 (코치) | `InvestmentInsight @@index([userId, type])` | 부족 — 최신순 정렬이 붙는다 → `@@index([userId, type, createdAt DESC])` 필요 |
| `payload.kind` 필터 (성적표) | 없음 | 불가 — JSON 조건. `kind` 컬럼 승격 필요(`DB-REQ-017`) |

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 인사이트 인덱스 (FR-20) | `InvestmentInsight` 에 `@@index([userId, type, createdAt(sort: Desc)])` 를 둔다. `signal-performance` 가 최근 100건을 최신순으로 읽는다 | Must |
| JSON 조건 (FR-21) | `payload.kind` 조건 쿼리를 더 늘리지 않는다. 컬럼 승격은 `DB-REQ-017` 이 맡는다 | Must |
| 실행 계획 (FR-22) | 인덱스 추가 후 `EXPLAIN (ANALYZE, BUFFERS)` 결과를 checklist 에 붙인다 | Must |

### 검색 · 추적 · 수량 목표

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 검색 계획 (FR-40) | 종목 검색 쿼리의 `EXPLAIN (ANALYZE)` 를 기록하고 30ms 안인지 본다. 인덱스는 만들지 않는다 — 넘을 때만 `pg_trgm` GIN 을 별도 마이그레이션으로 (D8) | Must |
| N+1 금지 (FR-41) | 검색 결과에 `isTracked` · `isHeld` 를 붙일 때 결과 행마다 쿼리를 돌지 않는다. 사용자의 관심 · 보유 심볼 집합을 한 번씩 읽고 메모리에서 맞춘다 | Must |
| M6 시간 (FR-42) | M6 소요 시간을 기록한다(1s 예산, 기본안 — 감사 문서 B5) | Should |
| 북마크 판정 (FR-43) | 뉴스 목록 `isBookmarked` 도 FR-41 과 같다 — 사용자 북마크 `newsId` 집합을 해당 기사 id 로 한 번 조회한다(`WHERE user_id = ? AND news_id IN (...)`) (D5) | Must |

### 정리 전/후 커넥션

서버 시세 잡은 지우지 않는다. 서버 잡은 `market_assets`, BFF 워커는 관심 목록 · 보유 가격을 써서 중복이 아니었다(`SRV-REQ-007` FR-2 정정).

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 상시 커넥션 (FR-30) | 정리 전/후 상시 커넥션 수를 `pg_stat_activity` 로 잰다 | Should |
| 시세 갱신 경로 (FR-31) | 정리 전/후 `MarketAsset` 갱신 빈도를 확인한다. 서버 잡 단일 경로로 유지돼야 한다 | Must |

### FR 대조 결과 (2026-11-19)

루트 `requirements/specs/done/WEB-perf-req-close-slice.md`(브랜치 `feat/web-perf-close`)가 FR 마다 코드 · 규칙으로 대조했다. F000 정리는 2026-10-30 에 끝났다(루트 `F000-legacy-cleanup`). 초대 · 인증은 Kotlin `identity`, 알림은 Kotlin `notification`(S2c · S3a)이다.

| FR | 판정 | 근거 |
|---|---|---|
| FR-1~5 · 10~12 | 대체 | 위험 1 · 2 소멸 — M2 · M5 실행 안 함(`DB-REQ-003`) |
| FR-20 · 22 | 대체 | 신호 성과는 `coach_recommendation_snapshots` 를 읽는다 — insight 최신순 100건 조회가 없다 |
| FR-21 | 충족 | `payload.kind` 조건 쿼리가 늘지 않았다 |
| FR-30 | 대체 | 정리 전 기준값을 더 얻을 수 없다(10-30 정정 — 줄어든 워커 없음) |
| FR-31 | 충족 | `market_assets` 정기 쓰기 = 서버 잡 하나(10-30 확인) |
| FR-40 · 41 | 충족 | 검색 11~27ms(BFF 경유) · 관심 `listAll` + 보유 1회(10-30) |
| FR-42 | 대체 | `Goal` 은 서버에서 지웠다(`20261103120000_drop_legacy_goals` — 저축 서비스로) |
| FR-43 | 대체 | 뉴스 목록에 `isBookmarked` 를 붙이지 않는다 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. Acceptance Criteria · Dependencies · Open Questions · 머리 정정 블록을 Changelog 로 옮겼다
  - 정정(2026-10-29 머리 블록): FR-30 · 31 · 수용 기준 "BFF worker 단일 경로" 는 2026-10-30 정정 — 서버 시세 잡은 지우지 않는다. 서버 잡은 `market_assets`, BFF `price-updater.worker` 는 관심 목록 · 보유 가격을 써서 중복이 아니었다(`SRV-REQ-007` FR-2 정정, 루트 `F000-legacy-cleanup`). 그 수용 기준은 "`market_assets` 정기 쓰기가 서버 잡 하나"로 읽는다(2026-10-30 확인 — 재시작 뒤 1초 안에 갱신). 위험 2(M2 백필)는 소멸 — M2 는 실행하지 않기로 확정(`DB-REQ-003`). Q2 닫힘(2026-10-07)
  - 배경: M1 · M2 · M5 는 Q2 결정 전 실행하지 않는다(`DB-REQ-003`, 2026-09-21 개정). 옛 F001~F004 원장 소비처 서술은 F001 · F002 가 `ADR-002` 로 빠져 F003 · F004 · F006 으로 바꿨다
  - 옛 표기: 부수 효과 항목은 `market-price-updater.worker`(서버) 제거로 DB 커넥션 상시 사용량이 줄어야 한다고 적었으나 2026-10-30 정정으로 취소(서버 잡 유지)
  - 선행 · 연동 · 규칙: 선행 `DB-REQ-001`(스키마) · `DB-REQ-003`(마이그레이션 순서) · 연동 `SRV-REQ-007`(worker 제거 — FR-30 · 31 이 그 효과를 측정) · 규칙 `performance-database.md`
  - 열린 질문(옛): 스테이징 환경 존재 여부(없으면 `pg_dump` 복원본에서 측정) · `PriceHistory` 의 실제 row 수(FR-3 판정 입력) · Q2(감사 문서)가 주식 유지로 닫히면 검색 대상이 수만 행 → `pg_trgm` 확장 설치 권한
  - 수용 기준(옛): `PriceHistory` · `TechnicalIndicator` row 수 기록 · M5 락 10초 이하(또는 컬럼 교체) · 전체 30초 이내 · `stock` row 수 기록(10,000건 초과 시 배치) · 백필 후 `ANALYZE` · `(userId, type, createdAt DESC)` 인덱스와 `EXPLAIN (ANALYZE, BUFFERS)`(`Seq Scan` 없음) checklist 첨부 · 워커 중단 · 재기동 순서 · 상시 커넥션 수 기록 · `MarketAsset` 갱신 서버 잡 단일 경로 · 검색 `EXPLAIN (ANALYZE)` 30ms 이내 · `isTracked` · `isHeld` · `isBookmarked` 판정 요청당 쿼리 1~2회(N+1 0건) · M6 소요 시간 기록
- **2026-11-19**: **정리 · done** — FR 대조(루트 `WEB-perf-req-close-slice.md`). 위험 1 · 2 · 전후 비교 · M6 대체, 검색 · 판정 FR 충족
- **2026-10-30**: FR-30 · 31 정정(머리 블록) — `market_assets` 단일 경로 = 서버 잡. 코드 · 스키마 무변경. 루트 `F000-legacy-cleanup`
- **2026-10-30**: 추적 상한 판정 — 관심 `listAll`(사용자당 ≤ 수십 행) + 보유 1회. 새 인덱스 없음(`@@index([userId, assetType])`). 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: **스토리보드 갭 감사 + ADR-002 반영.** 추가: 예산 3행(M6 · 검색 · 추적 판정) · FR-40~43(검색 EXPLAIN · 판정 N+1 금지 · M6 시간 · 북마크 판정). 인덱스 점검 표에서 반사실 · 취득가액 · 세금 소비처를 F003 · F004 · F006 으로 바꾸고 추적 · 검색 · 북마크 행 추가. 위험 1 · 2 는 **Q2 결정 전 해당 없음**. 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
