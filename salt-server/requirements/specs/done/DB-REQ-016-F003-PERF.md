---
id: DB-REQ-016
feature: F003
area: db
kind: PERF
title: "적립 > 밸류에이션 밴드 DB 성능 정의 (전부 캐시 히트)"
priority: medium
labels: [스키마 정의, 적립, db, performance, index, cache-hit, worker]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F003 밸류에이션 밴드 적립의 DB 성능 예산을 정의한다. 지표는 일 1회 갱신이라 조회가 전부 캐시 히트여야 하고, 예산이 가장 널널한 기능이다. 유일한 실시간 요소는 김프다.

v1 표(`IndicatorSnapshot` · `IndicatorTrackRecord` · `BandPreset`)와 워커는 예측 표 하나와 읽을 때 채움으로 대체됐다(`DB-REQ-013` · `SRV-REQ-020` 머리 블록). 아래는 지금 기준의 예산 · 인덱스 · 동작이다.

## Data Definition

### 예산

| 작업 | 예산 | 조건 |
|---|---|---|
| 주간 계획 조회 | 250ms | 전부 캐시 히트 |
| 지표 최신값 조회 | 20ms | `(indicator, asOf DESC) LIMIT 1` |
| 실패 이력 조회 | 30ms | `indicator @unique` |
| 밴드 설정 조회 | 20ms | `(userId, symbol)` |
| 이번 주 계획 조회 | 30ms | `(userId, weekOf, symbol)` |
| 연속 주차 · 누적액 | 100ms | 집계 |
| 김프 | 실시간, 30초 캐시 | 유일한 실시간 |
| 적립 완료 기록 | 50ms | upsert |
| 이번 달 적립 합계 | 50ms | `(userId, weekOf)` 범위 SUM (B20) |
| 기본액 저장 (+첫 주 계획 upsert) | 100ms | D9 · B12 |
| 지표 수집 (워커) | 지표당 2s · 총 10s | 일 1회 |
| 주간 계획 생성 (워커) | 사용자당 200ms | 주 1회 |

### 인덱스

| 쿼리 | 인덱스 | 상태 |
|---|---|---|
| `WHERE userId=? AND symbol=?` | `PlanSettings @@unique([userId, symbol])` — 실제 `plan_settings_user_id_key` | 유니크가 인덱스 |
| `WHERE userId=? AND weekOf=? AND symbol=?` | `WeeklyPlanExecution @@unique(...)` | 유니크가 인덱스 |
| `WHERE userId=? ORDER BY weekOf DESC LIMIT 12` | `@@index([userId, weekOf DESC])` | 신규 (연속 주차) |
| `WHERE userId=? AND weekOf BETWEEN ? AND ? AND status='executed'` (SUM) | `@@index([userId, weekOf DESC])` | 기존 인덱스 재사용 (B20) |

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 인덱스 (FR-1) | `(user_id, week_of DESC)` · 유일 키 · `plan_settings_user_id_key` 가 있다(`prisma/migrations/20261119300100_plan_weekly/migration.sql:22 · 56 · 57`) | Must |
| 실행 계획 (FR-2) | `EXPLAIN (ANALYZE, BUFFERS)` 를 checklist 에 붙인다(루트 슬라이스 실측 · `DB-REQ-013` 체크리스트) | Must |
| 월 합계 (FR-4) | 한 달 ≤ 5주 × 자산 2개 = 10행 이하 SUM 이다. 새 인덱스 · 집계 표를 만들지 않는다 — monthly p95 1.0ms | Must |

### 캐시 히트가 전제

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 외부 호출 (FR-10) | 지표는 일 1회 갱신이라 조회가 전부 캐시 히트다. 요청마다 외부 API 를 부르지 않는다 | Must |
| 계획 준비 (FR-11) | 주간 계획을 조회 때 계산하지 않는다. 읽을 때 멱등으로 채운다(`src/plan/application/lib/syncWeeks.ts:24`) | Must |
| 밴드 계산 (FR-12) | 요청 시 밴드 계산은 0건이다. weekly p95 2.9ms | Must |
| 예산 (FR-13) | 250ms 를 넘으면 캐시 전제가 깨진 것이다 | Must |

### 김프 — 유일한 실시간

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 출처 (FR-20 ~ FR-23) | 김프는 예측 배치가 만들어 뷰 열로 읽는다 | Must |
| 실패 | 김프가 없으면 `null` — 게이지만 숨기고 적립 금액은 유지한다(`src/plan/domain/policy/bandCard.ts:40-41`) | Must |

### 갱신 · 보존

| 항목 | 내용 | 우선순위 |
|---|---|---|
| 주 생성과 마감 (FR-34) | 지난 주 `planned` 를 `skipped` 로 마감하는 한 문장 — `infrastructure/PrismaExecutionStore.ts:70`. 주 생성은 `ON CONFLICT DO NOTHING`(`PrismaExecutionStore.ts:56`) | Must |
| 갱신 빈도 (FR-40 · FR-41) | 사람 표 둘은 갱신이 드물어 autovacuum 조정이 필요 없다. 스냅샷 표는 없어 보존 정책도 필요 없다 | Must |
| 응답 크기 (FR-51) | 실패 사례는 3건 + 전체 수만 전달한다 | Must |
| 누적액 | 누적액(`streak.cumulativeKrw`) 때문에 시작 주부터 읽는다(`syncWeeks.ts:30`) — 1인 1년 104행 · Seq Scan 0.08~0.15ms | Must |
| 거래 조회 | `PortfolioTransaction` 조회가 F003 경로(`src/plan`)에 0건이다(ADR-002) | Must |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 대체된 FR · Acceptance Criteria · Dependencies · Open Questions · 머리 정정 블록을 Changelog 로 옮겼다
  - 정정(2026-10-29 머리 블록): F004 3종 게이트가 `IndicatorTrackRecord` · `signalTypes` GIN 에 의존한다는 전제는 사실이 아니다 — F004 는 판단 · 추천 스냅샷 원장에서 실패사례를 읽는다(`SRV-REQ-024` FR-105 · 134 · 176, `GetCoachDetail.ts`). "M2 가 F004 보다 먼저" 순서 근거도 사라졌다 — `indicator` 컨텍스트 근거는 F003 착수 때 다시 쓴다
  - 대체된 FR(2026-11-19, `WEB-perf-req-close-slice.md` 대조): FR-1 의 스냅샷 · GIN · `(userId, status)` 인덱스(대상 표 · 쿼리 없음) · FR-3 GIN 이 F004 게이트 조회를 덮는지(10-29 정정) · FR-20~23 김프 TTL 30초 인메모리 캐시 → 예측 배치 → 뷰 열 · FR-30 · 31 · 32 · 33 · 35 `indicator-sync.worker`(일 1회 06:00 KST) · `weekly-plan.worker`(주 1회 월 07:00 KST) · 지수 백오프 3회 carry-forward · 총 10초 → 지표 수집은 `FC-REQ-029` · 주 생성은 읽을 때 멱등 채움 · FR-50 `BandPreset.rowsJson`(D9) → 밴드는 예측 행 `bands`(`SRV-REQ-022` 머리 블록) · FR-52 최근 12주만 조회 → 누적액 때문에 시작 주부터 읽음. 충족: FR-1 · 2 · 4 · 10~13 · 34 · 40 · 41 · 51. 미충족 없음. 판정 done
  - 옛 FR 번호(v1): FR-20 김프는 업비트 + 바이낸스 + 환율을 실시간으로 봄 · FR-21 TTL 30초 캐시 · FR-22 실패 시 게이지만 숨김 · FR-23 인메모리 캐시(이력 저장 불필요) · FR-32 두 워커는 DB 만 훑고 LLM 워커와 같은 큐에 넣지 않음 · FR-33 지표 수집 실패 지수 백오프 3회, 최종 실패 시 carry-forward · FR-35 사용자 ≤10명이라 총 10초 이내 · FR-41 `IndicatorSnapshot` 일 1회 × 지표 4개 = 연 1,460건이라 보존 정책 불필요 · FR-51 `hitsJson` · `missesJson` 각 5개 이하 전부 전달
  - 옛 인덱스(v1): `IndicatorSnapshot @@index([indicator, asOf DESC])` · `IndicatorTrackRecord @unique` · `@@index([signalTypes], type: Gin)`(F004 가 씀) · `@@index([userId, status])`(미실행 마감). 원장 매칭 예산 · `PortfolioTransaction` 주간 윈도우 인덱스는 2026-09-21 삭제(ADR-002 · B20)
  - 옛 표기(v1): FR-31 `weekly-plan.worker` 주 1회 · 옛 쿼리 `WHERE indicator=? ORDER BY asOf DESC LIMIT 1` · `WHERE indicator=?` · `WHERE signalTypes @> ARRAY[?]` · `WHERE userId=? AND status='planned'` · `@@unique` 는 `PlanSettings` · `WeeklyPlanExecution` 유일 키 · 사용자별 `bandConfigJson` 은 전역 프리셋으로(D9) · 주 생성 `PrismaExecutionStore.ts:70`(마감) · `infrastructure/PrismaExecutionStore.ts:56`(`ON CONFLICT DO NOTHING`)
  - 실측(2026-11-19): 임시 서버 4020(쿼리 줄 셈) · 임시 BFF 4011 · 예열 2회 뒤 10~20회 순차 · 웹은 투자 zone 운영 빌드 헤드리스 1440×900 3회(루트 `WEB-perf-req-close-slice.md` 실측 표). 수용 기준 "`PortfolioTransaction` 조회 0" — `src/plan` grep 0
  - 수용 기준(옛): 신규 인덱스 4개 · `EXPLAIN` checklist · GIN 이 F004 게이트 조회를 덮음 · 주간 계획 조회 p95 < 250ms · 지표 최신값 < 20ms · 요청 시 외부 지표 API 호출 0 · 밴드 계산 0 · 김프 TTL 30초 인메모리 · 김프 실패 시 게이지만 숨김 · `indicator-sync.worker` 같은 날 3회 실행해도 스냅샷 1건 · `weekly-plan.worker` 3회 실행해도 계획 1건 · 두 워커가 LLM 워커와 다른 큐 · 이전 주 미실행분 배치 `skipped` · 워커 총 10초 이내 · 연속 주차 최근 12주만 · 이번 달 합계 50ms 이내(B20)
  - 선행 · 구현 · 공유 · 규칙: 선행 `DB-REQ-013`~`015` · 구현 `SRV-REQ-023`(F003 PERF) · 공유 GIN 인덱스를 F004 가 씀(`DB-REQ-020`) · 규칙 `performance-database.md`
  - 열린 질문(옛): 김프 인메모리 캐시는 서버 재기동 시 사라지나 30초 값이라 문제 아님 · `IndicatorSnapshot` 백필 90일 = 360건 · GIN 인덱스가 배열 4개 이하에서 실익이 있는지(`IndicatorTrackRecord` 4행뿐이면 전체 스캔이 더 쌈 → 측정 후 제거 검토)
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — v1 표 · 워커 FR 대체 · 인덱스 · EXPLAIN · p95 확인. to-do → done
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. 원장 매칭 예산·인덱스 삭제(ADR-002 · B20). 이번 달 적립 합계·기본액 저장 예산, FR-4 추가. FR-50 개정(D9)
