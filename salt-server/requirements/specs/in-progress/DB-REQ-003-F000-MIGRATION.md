---
id: DB-REQ-003
feature: F000
area: db
kind: MIGRATION
title: "투자 > 정리 · 편집 마이그레이션 스키마 정의"
priority: high
labels: [스키마 정의, db, migration, rollback, backfill]
created: 2026-09-09
revised: 2026-12-03
source: FEATURE-000 FR-1/FR-34/FR-44, DB-REQ-001, DB-REQ-002 FR-60~62, pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

`DB-REQ-001`의 스키마 변경을 **독립 롤백 가능한 단계**로 나눈 마이그레이션을 정의한다.

M1(`kr_stock`만) · M3 · M4는 실행됐다. M2는 실행하지 않고, M5(`stock` 제거)는 미국 주식을 시작할 때 다시 정한다.

## Data Definition

### 마이그레이션 단계

| 단계 | 내용 | 상태 | 롤백 |
|---|---|---|---|
| M1 | `AssetType`에 `kr_stock` 추가(`ADD VALUE IF NOT EXISTS`, `20261007140000_kr_stock_foundation`, `DB-REQ-033`). `us_stock`은 추가하지 않음 | 실행 | 불필요(값 추가는 하위호환) |
| M2 | `stock` → `kr_stock` 백필 | **실행하지 않음** — `stock`은 미국 주식 의미(`toDetailAssetType`, `FEATURE-011` 기본안) | 역방향 UPDATE |
| M3 | `InviteCode` 생성 + `User` 역참조(`20260918071852`) | 실행 | 테이블 drop |
| M4 | `ai_analyses` · `ai_analysis_sessions` drop + `AnalysisStatus` · `PredictionType` drop(`20261030160000_drop_legacy_ai_analysis`) | 실행(2026-10-30) | `pg_dump` 복원 |
| M5 | `AssetType`에서 `stock` 제거(새 타입 + 컬럼 7개 교체 + 구타입 drop) | 보류 | 구타입 재생성 + 컬럼 역교체 |
| M6 | `goals`에 `target_quantity` · `symbol` 추가 + `target_amount` NOT NULL 해제 + CHECK 2개(`DB-REQ-001` FR-40~42, 이름 `20260921_goal_quantity_target`) | — | CHECK · 컬럼 drop + NOT NULL 복원. 수량 목표 row가 있으면 복원 불가 |

### 실행 조건

| 대상 | 조건 |
|---|---|
| 릴리스 (FR-1) | M1~M4는 R1, M5는 별도 R2. R1 안정화 없이 M5를 실행하지 않는다 |
| M5 전 (FR-2) | `grep -rn '"stock"' salt-server/src bff/src salt-microFe/apps --include="*.ts" --include="*.tsx"` = 0 |
| M2 (FR-3) | SQL로 작성하고 `UPDATE ... RETURNING`으로 영향 row 수를 남긴다 |
| M4 전 (FR-4 · FR-5) | `grep -rn "AIAnalysis\|AnalysisStatus\|PredictionType" salt-server/src bff/src --include="*.ts"` = 0, `pg_dump -Fc` + 복원 테스트 1회, 커밋 메시지에 기록 — 충족(139초, 원장 3종 일치) |
| M5 전 (FR-20 · FR-21) | `price_history` · `technical_indicators` row 수 측정. 락이 10초를 넘을 것 같으면 새 컬럼 → 배치 백필 → 교체 |
| 실행 시각 (FR-22) | 심야 5분 중단 창. 무중단을 목표로 하지 않는다 |

### 목표 수량 (M6)

| 항목 | 규칙 |
|---|---|
| 범위 (FR-40) | 추가 + 제약 완화만. 기존 row를 바꾸지 않는다(B5 기본안) |
| CHECK (FR-41) | Prisma가 못 만들어 SQL을 직접 편집. `prisma migrate diff`가 지우려 하지 않는지 확인 |
| 대조 (FR-42) | 전후 `SELECT count(*), count(target_amount) FROM goals`가 같다 |
| 롤백 (FR-43) | 롤백 SQL을 함께 커밋하고, 수량 목표 row가 있으면 실패한다고 주석에 적는다 |

### 백필 (M2를 다시 정할 때)

| 항목 | 규칙 |
|---|---|
| 대상 (FR-10) | `investment_watchlist` · `portfolio_transactions` · `portfolio_holdings` · `market_assets` · `price_history` · `technical_indicators` · `investment_insights` |
| 분포 (FR-11) | 전후 `SELECT asset_type, count(*) ... GROUP BY 1` 대조 |
| 0건 (FR-12) | no-op. M5를 합칠지는 실측 후 결정. 2026-10-07 기준 `stock` 행 0건 |

### 검증

| 항목 | 규칙 |
|---|---|
| FR-30 · FR-31 | 단계마다 `npx prisma migrate status` clean, 이후 `npx prisma generate` → `npm run build` |
| FR-32 | 원장 3종 `count(*)`가 M1 전 = M5 후 |
| FR-33 | 보존 모델 16종이 `\dt`에 있다 |
| FR-34 | 동면 route 1개를 재등록해 200 확인 |
| 기록 | `requirements/reports/checklists/DB-REQ-003.md`. M4 복원 테스트 오류 0 |

### 관련 · 남은 질문

| 대상 | 내용 |
|---|---|
| 선행 | `DB-REQ-001` · `DB-REQ-002`(FR-60~62) · `SRV-REQ-006`(M4 전에 정리 코드 배포) · `SRV-REQ-007`(서버 정리) |
| 후속 | `DB-REQ-015` · `DB-REQ-018` · `DB-REQ-021` |
| 질문 | `price_history` row 수(FR-21). 마이그레이션 실행 환경(로컬 단일 / 배포 환경) |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 계획 이름은 `20260909_asset_type_expand` · `20260909_asset_type_backfill` · `20260909_invite_code` · `20260909_drop_ai_analysis` · `20260909_asset_type_narrow` 였고 `prisma/migrations/20260909_*`
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) — 투자 화면 `apps/web/src` → `packages/domain-invest/src` 이동(`b00b0cea`, 파일 1개). 후속 `c5ec66ed` 로 `entities/portfolio/model/messages.ts` 의 홈 전용 머리 문구 둘 삭제. DB 무변경
- **2026-10-30**: M4 실행 — FR-4 · FR-5 충족. 계획 이름 대신 실제 날짜. diff 의 `coach_recommendation_snapshots` 인덱스 이름 드리프트 2건은 넣지 않음. to-do → in-progress. 루트 `F000-legacy-cleanup`
- **2026-10-30**: 검색 자산군은 `crypto` · `kr_stock`(F011). 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-30**: 파일만 걸침 — 웹 `entities/market/model/messages.ts` · `types.ts` 에 차트 `1w` · `ChartPeriod.Week`. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-29**: 전수 조사 — M3 · M1(`kr_stock`만) 실행 확인, Q2 닫힘
- **2026-10-07**: Q2 가 F011 에서 닫힘 — `stock` 은 미국 주식 의미로 남기고 M2 는 실행하지 않음
- **2026-09-21**: 스토리보드 갭 감사 + `ADR-002` — M6 · FR-40~43 추가(B5), M1 · M2 · M5 는 Q2 결정 전 실행 금지. `DB-REQ-006` · `009` · `012` 삭제
