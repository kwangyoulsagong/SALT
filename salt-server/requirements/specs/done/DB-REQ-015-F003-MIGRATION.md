---
id: DB-REQ-015
feature: F003
area: db
kind: MIGRATION
title: "적립 > 밸류에이션 밴드 마이그레이션 스키마 정의 (신규 테이블 · 배수 CHECK · 첫 저장)"
priority: high
labels: [스키마 정의, 적립, db, migration, seed, track-record, gin-index]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F003 밸류에이션 밴드 적립의 마이그레이션을 정의한다. 추가만 하는 마이그레이션이라 위험이 낮고, 사용자 행은 시드가 아니라 첫 저장이 만든다.

v1 의 마이그레이션 M1~M5 와 시드 셋은 F003 v2 의 마이그레이션 셋과 예측 산출로 대체됐다(`DB-REQ-013`). 성적 · 실패 사례는 시드가 아니라 예측이 사전등록 규칙으로 뽑는다(`FC-REQ-029`).

## Data Definition

### 마이그레이션

추가만 하는 마이그레이션 셋이다. 어느 것도 drop 이 없다.

| 이름 | 내용 |
|---|---|
| `20261119200000_forecast_accumulation_band` | 예측 쪽 밴드 표 |
| `20261119300000_forecast_accumulation_band_week` | 예측 쪽 주 단위 표 |
| `20261119300100_plan_weekly` | 주간 적립 표와 `weekly_plan_executions_multiplier` CHECK |

| 항목 | 내용 |
|---|---|
| 추가만 한다 (FR-4) | drop 이 없어서 `pg_dump` 는 필수가 아니다. 셋 다 추가만 한다 |
| 배수 CHECK (FR-3) | `weekly_plan_executions_multiplier` — `multiplier >= 0 AND multiplier <= 3`. `prisma/migrations/20261119300100_plan_weekly/migration.sql:47` |
| 마이그레이션 상태 | `prisma migrate status` clean + `npm run build` 통과. 로컬 `migrate deploy` · 그림자 DB 차이 0(`DB-REQ-013` 체크리스트) |

### 사용자 행 — 첫 저장이 만든다 (FR-20 · FR-23)

| 항목 | 내용 |
|---|---|
| 만드는 때 | 온보딩 3단계에서 월 적립액 하나만 묻고 주간 기본액을 자동 계산한다. 저장은 `PATCH /api/plan/settings` 첫 호출이다(`SRV-REQ-021` FR-20, 기본안 — 감사 문서 B12) |
| 멱등 | 사용자 행 생성은 upsert 다. `src/plan/application/UpdatePlanSettings.ts:35-43` · `ON CONFLICT (user_id)`(`infrastructure/PrismaPlanSettingsStore.ts:32`) |
| 시드 아님 | 사용자 `PlanSettings` 행은 시드가 아니라 이 첫 저장이 만든다 |

### 성적 · 실패 사례 (FR-17)

| 항목 | 내용 |
|---|---|
| 출처 | 사례는 예측이 사전등록 규칙으로 뽑은 산출뿐이다. 근거 없이 만든 사례는 0건이다(`salt-forecast/src/salt_forecast/domain/accumulation.py:307-308`) |
| 시드 | `IndicatorTrackRecord` 시드는 쓰지 않는다(`FC-REQ-029`, `FE-REQ-022` 머리 블록 "v1 시드 안 씀") |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 대체된 v1 설계 · Acceptance Criteria · Dependencies · Open Questions 를 Changelog 로 옮겼다
  - 정정(2026-10-29 머리 블록): F004 3종 게이트가 `IndicatorTrackRecord` · `signalTypes` GIN 에 의존한다는 전제는 사실이 아니다 — F004 는 판단 · 추천 스냅샷 원장에서 실패사례를 읽는다(`SRV-REQ-024` FR-105 · 134 · 176, `GetCoachDetail.ts`). "M2 가 F004 보다 먼저" 순서 근거도 사라졌다 — `indicator` 컨텍스트 근거는 F003 착수 때 다시 쓴다
  - 대체된 FR(2026-11-19, `WEB-perf-req-close-slice.md` 대조): FR-1 → 마이그레이션 셋 위 3개 · FR-2 · 5 GIN · "M2 가 F004 보다 먼저"(10-29 정정) · FR-10~16 `IndicatorTrackRecord` 시드(`prisma/seed/indicator-track-records.ts`) → 예측이 사전등록 규칙으로 산출(`FC-REQ-029`) · FR-21 · 25 `BandPreset` → 사전등록 `bands`(예측 행), 바꾸면 사전등록 판이 오른다(`@2`, 글로벌 플랜 판단 1) · FR-22 CAPE 최저 배수 0.25x → CAPE 범위 밖(글로벌 플랜 범위 밖 표) · FR-24 국내주식 `PlanSettings` `excluded` → 국내는 코스피 지수로 대상이 됐다(글로벌 플랜), `excluded` 폐기 · FR-30~32 지표 백필 → `FC-REQ-029`(BTC 2014~ · 코스피 2006~ 원천 수집). 충족: FR-3 · 4 · 17 · 20 · 23. 미충족 없음. 판정 done
  - 옛 마이그레이션(v1): M1 `20260909_indicator_snapshot`(`IndicatorSnapshot`) · M2 `20260909_indicator_track_record`(`IndicatorTrackRecord` + GIN 인덱스 `signalTypes`, `CREATE INDEX CONCURRENTLY` 불필요) · M3 `20260909_plan_settings`(`PlanSettings` + `User` 역참조) · M4 `20260909_weekly_plan_execution`(`WeeklyPlanExecution` + 배수 CHECK, `matchedTransactionId` 없음 · `bandPresetVersion` 포함) · M5 `20260921_band_preset`(`BandPreset` + 시드 2행). 롤백은 모두 테이블 drop. M3 · M4 는 개정된 스키마로 처음부터 만든다(`bandConfigJson` · `matchedTransactionId` 를 만들었다 지우는 마이그레이션 없음)
  - 옛 시드(v1) `IndicatorTrackRecord`: `mvrv_z`(바닥 4건 2011-11 · 2015-01 · 2018-12 · 2022-11 = 4/4, 미검출 2025-10 사이클 톱 이후 −52%, `signalTypes` `["ai_coach", "scalp", "long_term", "buy"]`) · `puell`(`[]`) · `cape`(`["long_term"]`) · `kimchi_premium`(2022-06 마이너스 프리미엄이 바닥과 겹침, `[]`). 항목은 `{ date, event, outcome }`, 출처는 `summary`, 시드는 `indicator @unique` upsert 멱등, 매핑 없는 지표는 게이트가 차단할 뿐. 근거 없이 만들지 않는다
  - 옛 시드(v1) `BandPreset` 2행(D9): `mvrv_z` · `KRW-BTC` 5밴드(`Z<0` 3.0x / `0≤Z<2` 2.0x / `2≤Z<5` 1.0x / `5≤Z<7` 0.5x / `Z≥7` 0.0x) · `cape_percentile` · `US-VOO` 5밴드(`<20p` 3.0x / `20~50p` 2.0x / `50~80p` 1.0x / `80~95p` 0.5x / `≥95p` 0.25x). 읽기 전용. `BandPreset.indicator @unique` upsert, 사용자 행은 `@@unique([userId, symbol])` upsert, 시드 값을 바꾸면 `version` 을 올린다. `PlanSettings` 기본 배분: `KRW-BTC` · `US-VOO` 의 `monthlyBaseKrw` = 사용자 입력(온보딩 3단계) × 서버 설정 프리셋 배분(스토리보드 예시 125,000 : 200,000)
  - 옛 FR 번호(v1): FR-5 M2 가 F004 보다 먼저 · FR-11 `mvrv_z` 의 `hitsJson` 에 바닥 4개 `missesJson` 에 2025-10 톱 미검출 · FR-12 항목에 날짜 · 사건 · 결과 · FR-13 출처를 `summary` 에 · FR-14 `signalTypes`(F004 게이트 매핑) · FR-15 시드 멱등 · FR-16 시드가 불완전해도 안 깨짐 · FR-31 백필 배치 · FR-32 실패 날짜는 비움. 지표 백필의 목적은 `staleDays` 가 의미를 갖게 하는 것이었다. `BandPreset.indicator` 의 `@unique` 는 위 `BandPreset` 시드 항목
  - 옛 백필: 첫 실행 시 최근 N일(기본 90일) 지표 백필 · 배치 · 소스 호출 한도 준수 · 실패 날짜는 비우고 추정값 0건
  - 수용 기준(옛): M1~M4 각각 독립 마이그레이션 · `signalTypes` GIN · 배수 CHECK 범위 밖 insert 실패 · M2 가 F004 마이그레이션보다 먼저 · `mvrv_z` 시드 바닥 4건 + 2025-10 톱 미검출 · 시드 2회 실행 멱등 · `BandPreset` 2행 사용자 변경 경로 0건 · 온보딩 첫 저장이 `PlanSettings` 행 생성(B12) · CAPE 최저 0.25x 0x 0건 · 국내주식 `PlanSettings` 0건 `excluded` · 백필 배치 · `prisma migrate status` clean + `npm run build` 통과
  - 선행 · 후속 · 구현: 선행 `DB-REQ-013`(스키마) · 후속 `DB-REQ-019`(F004 마이그레이션 — `signalTypes` 매핑 의존, `DB-REQ-019` FR-21 과 같은 데이터) · 구현 `SRV-REQ-022`(F003 DATA — 워커)
  - 열린 질문(옛): `puell` · `cape` · `kimchi_premium` hits/misses 확인처(확인될 때까지 배수 카드 렌더 안 함) · 지표 데이터 소스 미확정(`DB-REQ-013` Open Question) · 기본 배분 비율(BTC : S&P500 ETF — 스토리보드 예시 125,000 : 200,000 ≈ 38 : 62 는 근거 없음, 사용자 확인 필요 · 배분 사용자 변경 여부 `SRV-REQ-021` Open Question) · 백필 90일 적절성(백테스트 참고 계산 FEATURE-003 검증 계획 7번)
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — M1~M5 · 시드 FR 대체(v2 마이그레이션 셋 · 예측 산출) · 배수 CHECK 확인. to-do → done
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. M5(`BandPreset`) 추가, FR-1·FR-20·FR-21 개정(D9 · B12), FR-25 추가. M4에서 `matchedTransactionId` 제거(ADR-002)
