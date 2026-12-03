---
id: DB-REQ-019
feature: F004
area: db
kind: MIGRATION
title: "코치 > F004 AI 코치 추천 마이그레이션 정의 (JSON → 컬럼 백필 · 매핑 시드)"
priority: high
labels: [스키마 정의, 코치, db, migration, backfill, json-to-column, seed]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F004 AI 코치 추천이 만든 마이그레이션의 순서 · 되돌리기와 지켜야 할 규칙을 정의한다. 당초 위험은 `payload` JSON 에서 컬럼으로 값을 백필하는 일이었지만, 지금은 추천이 낼 때마다 원장 행(`coach_recommendation_snapshots` · `symbol_judgment_snapshots`)을 열로 쓰므로 백필 자체가 일어나지 않았다.

실제로 적용된 것은 생성 기록 · 프로필 열 · 게이지 적중률 표 셋이고, 모두 추가만 있어 drop 이 없다. `payload` · `confidence` 열과 `smart_buy_zone` enum 값은 지우지 않는다.

## Data Definition

### 적용된 마이그레이션

| 단계 | 이름 | 내용 | 되돌리기 |
|---|---|---|---|
| M6 | `20260923042043_add_coach_generation_log` | `CoachGenerationLog` 신설 | 테이블 drop. 신규 데이터만 손실 |
| M7 | `20260923041818_add_coach_profile_mode_level` | `UserInvestmentProfile.defaultMode` · `notificationLevel` 추가 | 컬럼 drop. 데이터 무손실 |
| M9 | `20260921084152_add_gauge_track_record` | `GaugeTrackRecord` 신설 | 테이블 drop. 워커가 다시 집계할 수 있다 |

- 마이그레이션 하나에 목적 하나다. 세 마이그레이션 모두 drop 이 없어 한 릴리스에 묶을 수 있다(FR-40)
- M9 직후 테이블은 비어 있다. 첫 집계는 일 1회 워커가 채운다(`SRV-REQ-026` · `investment-insight.worker.ts:83` · `RefreshGaugeTrackRecords.ts`). 마이그레이션 안에서 집계 SQL 을 돌리지 않는다 — 수 분이 걸릴 수 있고 롤백 단위가 섞인다(FR-42)

### 지우지 않는 것

| 대상 | 규칙 |
|---|---|
| `payload` (FR-30 · 31) | 백필 여부와 무관하게 지우지 않는다. 지우는 마이그레이션을 만들지 않고 표시용으로 계속 쓴다(`schema.prisma:579`) |
| `confidence` 열 (FR-43) | drop 하지 않는다. 신뢰도 노출 중단(D3)은 데이터 삭제가 아니다. drop 은 새 코드에서 읽기 0건이 확인된 뒤 별도 릴리스에서 검토한다. 응답 노출은 차단돼 있다(`BFF-REQ-023` 머리 정정, `schema.prisma:578`) |
| `smart_buy_zone` enum 값 (FR-44) | 제거하지 않는다(`DB-REQ-017` FR-30 개정 — 생성 재개, `schema.prisma:557`) |

### 되돌리기

| 대상 | 롤백 |
|---|---|
| M6 | 테이블 drop. 신규 데이터만 손실 |
| M7 | 컬럼 drop. 데이터 무손실 |
| M9 | 테이블 drop. 신규 데이터만 손실(워커가 다시 집계) |

### 백필이 일어나지 않은 이유

추천을 낼 때마다 불변 스냅샷 행 `coach_recommendation_snapshots` 를 남기기로 하면서(F010 슬라이스 0) 값(`action` · `score` · `signalType`)은 처음부터 열로 쓰인다. 종목 판단도 별도 표 `symbol_judgment_snapshots` 다. `investment_insights` 에는 `kind` · `action` · `score` · `signalType` 열이 없다(`schema.prisma:567-593`). 같은 값은 원장 열에 있다 — `CoachRecommendationSnapshot`(`schema.prisma:600-623`, `20260928101000_coach_recommendation_snapshots`) · `SymbolJudgmentSnapshot`(`:637~`). `signalType` 은 `coach.<action>` · `<mode>.<action>` 으로 계산한다(`schema.prisma:606`, `SRV-REQ-024` 매핑 표 D).

피드백은 `CoachFeedback` 표 없이 `investment_insights` 행으로 둔다(`RecordCoachFeedback.ts`). 추천 조회와 섞이던 결함은 키 접두사로 가른다(`DB-REQ-020` FR-1, 2026-11-19).

### 의존

| 항목 | 내용 |
|---|---|
| 선행 | `DB-REQ-017`(스키마) · `DB-REQ-013`(`IndicatorTrackRecord`) |
| 구현 | `SRV-REQ-026`(F004 DATA) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 머리 안내 · 대체된 FR · 수용 기준 · 열린 질문 · 정리 표를 Changelog 로 옮겼다
  - 전수 조사(2026-10-29) 정정: M6 · M7 · M9 실행됨(`20260923042043_add_coach_generation_log` · `20260923041818_add_coach_profile_mode_level` · `20260921084152_add_gauge_track_record`) · M8 은 별도 표로 대체. 실패사례 출처 · FR-12 의 N+1 `signal-performance.service.ts` 는 지난 일 — 스냅샷 원장 · `collectPerformanceSamples` 삭제(`SRV-REQ-024` FR-176)
  - 옛 마이그레이션 순서(대체): M1 `20260909_insight_columns`(`InvestmentInsight` 에 `kind` · `action` · `score` · `signalType` · `generatedAt` 추가, 전부 nullable — 롤백 컬럼 drop) · M2 `20260909_insight_backfill`(`payload` 에서 추출 — 롤백 컬럼 `NULL`) · M3 `20260909_insight_indexes`(인덱스 3개) · M4 `20260909_insight_score_check`(`score` CHECK, 백필 후) · M5 `20260909_coach_feedback`(`CoachFeedback` 신설) · M6 `20260909_coach_generation_log` · M7 `20260909_profile_coach_fields` · M8 `20260921_insight_mode_column`(`InvestmentInsight.mode` + `(symbol, kind, mode, createdAt DESC)` 인덱스) · M9 `20260921_gauge_track_record`
  - 대체된 FR(2026-11-19 정리, `WEB-perf-req-close-slice.md`, 브랜치 `feat/web-perf-close` — 이 REQ 에 남은 FR 없음 → done, 이번 브랜치 마이그레이션 0): M1 ~ M4 · FR-1 ~ 5(컬럼 · 인덱스 · CHECK · nullable · 순서 — 원장 열로 대체) · M5(`CoachFeedback` 표를 만들지 않음) · M8 · FR-40 · 41(`mode` 열 대신 별도 표 `symbol_judgment_snapshots`, `SRV-REQ-024` FR-107 머리 정정 · M8 은 백필하지 않는다 — 기존 행은 `mode = NULL`) · FR-10 ~ 17(백필 없음 — 백필 전 `payload` 샘플 조사 · `payload->>'kind'` 등 추출 경로 · `signalType` fallback 체인 `query.signalKey ?? payload.mode ?? payload.recommendation?.action ?? 'ai_coach'` · 추출 실패 `null` · 컬럼별 null 비율 기록 · 10,000건 초과 시 1,000건 배치 · 백필 후 `ANALYZE` · `score` 범위 밖 `null`) · FR-20 ~ 24 · 45 · 46(매핑 시드 — `IndicatorTrackRecord` 모델이 없다: schema · 코드 0, `policy/coachDetail.ts:21-24` 주석에만, `prisma/seed*` 없음. 시드 스크립트 `prisma/seed/signal-track-mapping.ts` · `signalTypes String[]` 열 · 시드 행 12행(저장 추천 `coach.<action>` 4 + 종목 판단 `<mode>.<action>` 8 — `scalp` · `long_term` × `review_short_opportunity` · `review_accumulation` · `wait` · `avoid`) · 연결 수 / 전체 기록. 실패사례 출처는 원장의 사후 결과 — `DB-REQ-018` 머리 정정 · 표본 20 미만은 `insufficient_sample`(`SRV-REQ-024` FR-176) · v2 는 꼬리표 `ADR-010` v2)
  - 충족 판정(2026-11-19): M6 · M7 · M9 · FR-30 · 31(`payload` 를 지우는 마이그레이션 0) · FR-42(`investment-insight.worker.ts:83` · `RefreshGaugeTrackRecords.ts`) · FR-43 · FR-44. 수용 기준 `migrate status` · `build`: 이번 브랜치 마이그레이션 0 · 서버 `npm run build` 통과(루트 슬라이스 검증) — 스키마 ↔ DB 의 기존 차이는 `DB-REQ-017` 2026-11-17 행
  - 수용 기준(옛): M1~M9 각각 독립 마이그레이션 파일 · M4 가 M2 이후이고 M3 이 M2 이후 · M2 전 `payload` 샘플 조사 기록 · 추출 경로 문서화 · 추출 실패 row 가 `null` · 컬럼별 null 비율 기록 · 10,000건 초과 시 배치 · 백필 후 `ANALYZE` · `score` 범위 밖 `null` · M4 CHECK 성공 · 매핑이 데이터로 시드 · 시드 2회 실행 멱등 · 매핑 없는 `signalType` 에서 게이트 차단 · `payload` 유지 · M8 에 백필 없음 · M9 에 집계 SQL 없음 · `confidence` · `smart_buy_zone` drop 안 됨 · 매핑 시드 12행 · `prisma migrate status` clean + `npm run build` 통과
  - 열린 질문(옛): `payload` 실제 구조(FR-10 선결) · `signalType` fallback 체인이면 같은 의미의 신호가 여러 `signalType` 으로 갈릴 수 있어 정규화가 필요할 수 있음 · 매핑을 `IndicatorTrackRecord.signalTypes String[]` 로 둘지 별도 테이블로 둘지(배열이면 역방향 조회에 GIN 인덱스) · 종목 판단 8종이 어떤 `IndicatorTrackRecord` 와 이어지는가 — 2026-09-21 D11 로 닫힘(잇지 않는다. 종목 판단은 RSI · 심리 · 대량 체결로 점수를 매긴다 — `modeDecision.ts`. 이어지지 않으면 종목 경로는 실패 이력 데이터를 새로 적재해야 렌더된다 — `SRV-REQ-024` Open Question)
  - 되돌리기 옛 표: M1 · M3 · M4 · M7 · M8 컬럼 · 인덱스 · 제약 drop(M8 은 워커가 채운 `mode` 만 사라진다 — `payload` 에 같은 값이 있다) · M2 컬럼을 `NULL` 로 되돌린다(원본 `payload` 가 그대로라 재백필 가능) · M5 · M6 · M9 테이블 drop. FR-5: M2 백필 전에 스냅샷을 남긴다(`pg_dump` 는 필수 아님). FR-2: M4 는 M2 이후. FR-3: M3 은 M2 이후. FR-4: M1~M7 을 한 릴리스에 배포할 수 있다
  - FR 상세(옛 · 대체): FR-11 추출 경로 `kind` ← `payload->>'kind'` · `action` ← `payload->'recommendation'->>'action'` · `score` ← `payload->'recommendation'->>'score'` · FR-10 `SELECT payload FROM investment_insights LIMIT 50` 로 구조 확인. FR-12 `signalType` 후보 `payload.mode`(`scalp` / `long_term`) 또는 `payload.recommendation.action` — `signal-performance.service` 의 현재 fallback 체인이 답. FR-13 추출 실패 row 는 `null`(추정값 금지) · FR-14 null 비율 기록 · FR-15 대상 row 수 측정 · FR-16 `ANALYZE` · FR-17 `score` 범위 밖은 `null`. FR-21 매핑은 `IndicatorTrackRecord.signalTypes String[]` 열 · FR-22 시드 스크립트 · FR-23 매핑 없으면 게이트 차단(정상) · FR-24 시드는 멱등(upsert). FR-31 `payload` 를 지우는 마이그레이션 금지 · FR-41 M8 은 백필하지 않는다(`payload.mode` 가 있어도 저장 추천의 모드) · FR-46 시드 결과 "연결된 signalType 수 / 전체" 기록. FR-45 종목 판단 8행은 `IndicatorTrackRecord` 와 잇지 않는다(D11) — 실패 이력은 `symbol_judgment` 스냅샷의 사후 결과(`SRV-REQ-024` FR-134). 종목 판단 · 게이지 적중률 추가 근거는 F003 의 밸류에이션 지표 실패 이력과 1:1 이 아닐 수 있다는 점(`modeDecision.ts`)이다
  - 정리 문서: 루트 `requirements/specs/done/WEB-perf-req-close-slice.md`
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 백필 · 매핑 시드 FR 은 원장(`coach_recommendation_snapshots` · `symbol_judgment_snapshots`)으로 대체, M6 · M7 · M9 · `payload` · `confidence` · `smart_buy_zone` 유지는 충족. 남은 FR 없음 → to-do → **done**
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` D11 ~ D13 반영. FR-45 개정 — 종목 판단 8행은 `IndicatorTrackRecord` 와 잇지 않는다(D11). Open Question 닫음
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. M8(`mode` 컬럼) · M9(`GaugeTrackRecord`) 추가. 신규 FR-40~46(백필 없음 · 첫 집계는 워커 · `confidence`/`smart_buy_zone` drop 금지 · 매핑 시드를 종목 경로 8종까지 확장(B18))
