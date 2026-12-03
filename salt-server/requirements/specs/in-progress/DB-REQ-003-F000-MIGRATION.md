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

`DB-REQ-001`의 스키마 변경을 되돌릴 수 있는 단계로 나눠 정의한다.

국내 주식 추가(M1), 초대 코드(M3), 옛 AI 분석 표 삭제(M4)는 끝났다. 백필(M2)은 하지 않고, `stock` 제거(M5)는 미국 주식을 시작할 때 다시 정한다.

## Data Definition

### 단계와 상태 (FR-1)

| 단계 | 하는 일 | 상태 | 되돌리는 법 |
|---|---|---|---|
| M1 | 자산 종류에 `kr_stock` 추가 | 완료 | 필요 없음 |
| M2 | `stock`을 `kr_stock`으로 바꾸기 | 하지 않음. `stock`은 미국 주식을 뜻한다 | 반대로 바꾸기 |
| M3 | 초대 코드 표 만들기 | 완료 | 표 삭제 |
| M4 | 옛 AI 분석 표 두 개와 타입 두 개 삭제 | 완료(2026-10-30) | 백업 복원 |
| M5 | 자산 종류에서 `stock` 빼기 | 보류 | 옛 타입 다시 만들기 |
| M6 | 목표에 수량 칼럼과 종목 칼럼 추가 | - | 칼럼 삭제. 수량 목표가 있으면 되돌릴 수 없다 |

- M1~M4와 M5는 따로 배포한다. M1~M4가 안정된 뒤에만 M5를 한다.

### 삭제 전 확인 (FR-2 · FR-4 · FR-5)

- M4 전에는 코드에서 옛 이름을 쓰는 곳이 없는지 검색하고, 백업을 만들어 복원까지 한 번 해 본다. 결과는 커밋 메시지에 남긴다.
- M5 전에는 코드에 `"stock"`이 남아 있지 않아야 한다.

### 백필 (FR-3 · FR-10~12)

- M2를 다시 하게 되면 자산 종류를 가진 7개 표를 모두 바꾼다.
- 바꾸기 전과 후의 종류별 건수를 기록해 비교하고, 바뀐 건수도 남긴다.
- 2026-10-07 기준 `stock`인 데이터는 없다.

### 잠금 시간 (FR-20~22)

- M5 전에 가격 이력 표와 기술 지표 표의 건수를 잰다.
- 표가 10초 넘게 잠길 것 같으면, 새 칼럼을 만들어 나눠 옮긴 뒤 바꾼다.
- 심야에 5분 정도 멈추고 실행한다.

### 단계마다 확인 (FR-30~34)

- 마이그레이션 상태가 깨끗하고 빌드가 통과해야 한다.
- 보유 기록과 가격 이력의 건수가 전후에 같아야 한다.
- 남기기로 한 16개 모델이 그대로 있어야 한다.
- 꺼 둔 기능 하나를 다시 켜서 정상 응답하는지 확인한다.

### 수량 목표 (FR-40~43)

- 칼럼 추가와 제약 완화만 하고 기존 데이터는 바꾸지 않는다.
- 데이터베이스 제약(CHECK)은 SQL에 직접 넣고, 다음 마이그레이션에서 지워지지 않는지 확인한다.
- 전후에 목표 건수와 목표 금액이 있는 건수가 같아야 한다.
- 되돌리는 SQL을 함께 올리고, 수량 목표가 있으면 실패한다고 적어 둔다.

### 관련 문서와 남은 질문

- 먼저 읽을 문서는 `DB-REQ-001`, `DB-REQ-002`(FR-60~62), `SRV-REQ-006`, `SRV-REQ-007`이다. 다음은 `DB-REQ-015`, `DB-REQ-018`, `DB-REQ-021`이다.
- 점검 결과는 `requirements/reports/checklists/DB-REQ-003.md`에 남긴다.
- 가격 이력 건수와 마이그레이션을 실행할 환경을 확인해야 한다.

## Changelog

- 구현: M1 `20261007140000_kr_stock_foundation`(`DB-REQ-033`) · M3 `20260918071852` · M4 `20261030160000_drop_legacy_ai_analysis`(복원 139초) · M6 `20260921_goal_quantity_target`
  - 확인 명령: `grep -rn '"stock"' salt-server/src bff/src salt-microFe/apps --include="*.ts" --include="*.tsx"` · `grep -rn "AIAnalysis\\|AnalysisStatus\\|PredictionType" salt-server/src bff/src` · `pg_dump -Fc` · `npx prisma migrate status` · `npx prisma generate` · `npm run build`
- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 계획 이름은 `20260909_asset_type_expand` · `20260909_asset_type_backfill` · `20260909_invite_code` · `20260909_drop_ai_analysis` · `20260909_asset_type_narrow` 였고 `prisma/migrations/20260909_*`
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) — 투자 화면 `apps/web/src` → `packages/domain-invest/src` 이동(`b00b0cea`, 파일 1개). 후속 `c5ec66ed` 로 `entities/portfolio/model/messages.ts` 의 홈 전용 머리 문구 둘 삭제. DB 무변경
- **2026-10-30**: M4 실행 — FR-4 · FR-5 충족. 계획 이름 대신 실제 날짜. diff 의 `coach_recommendation_snapshots` 인덱스 이름 드리프트 2건은 넣지 않음. to-do → in-progress. 루트 `F000-legacy-cleanup`
- **2026-10-30**: 검색 자산군은 `crypto` · `kr_stock`(F011). 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-30**: 파일만 걸침 — 웹 `entities/market/model/messages.ts` · `types.ts` 에 차트 `1w` · `ChartPeriod.Week`. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-29**: 전수 조사 — M3 · M1(`kr_stock`만) 실행 확인, Q2 닫힘
- **2026-10-07**: Q2 가 F011 에서 닫힘 — `stock` 은 미국 주식 의미로 남기고 M2 는 실행하지 않음
- **2026-09-21**: 스토리보드 갭 감사 + `ADR-002` — M6 · FR-40~43 추가(B5), M1 · M2 · M5 는 Q2 결정 전 실행 금지. `DB-REQ-006` · `009` · `012` 삭제
