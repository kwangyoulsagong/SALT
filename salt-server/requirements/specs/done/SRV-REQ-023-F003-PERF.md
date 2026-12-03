---
id: SRV-REQ-023
feature: F003
area: srv
kind: PERF
title: "플랜 > 밸류에이션 밴드 적립 서버 성능 정의 (캐시 히트 전제)"
priority: medium
labels: [스키마 정의, 플랜, performance, budget, cache-hit, worker, kimchi]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F003 `plan` 경로의 서버 성능 예산과 경계를 정의한다. F003은 예산이 가장 널널한 기능이다. 조회는 전부 캐시 히트여야 하고, 250ms를 넘으면 캐시 전제가 깨진 것이다.

지표 수집 · 김프 · 밴드 계산은 예측 배치(`FC-REQ-029`)가 하고, 서버는 금액과 사람 기록만 다룬다(`SRV-REQ-020` · `022`). 그래서 요청 안에는 외부 호출도 밴드 계산도 없다. 실측은 임시 서버 4020(쿼리 줄 셈) · 임시 BFF 4011 · 예열 2회 뒤 10~20회 순차이고, 웹은 투자 zone 운영 빌드 헤드리스 1440×900 3회다(루트 `WEB-perf-req-close-slice.md` 실측 표).

## Data Definition

### 예산

| 작업 | 예산 | 실측 | 조건 |
|---|---|---|---|
| `GET /api/plan/weekly` | 250ms | p50 1.3 / p95 2.9ms · 쿼리 5 | 전부 캐시 히트 |
| `GET /api/plan/settings` | 30ms | p95 0.7ms | |
| `PATCH /api/plan/settings` | 100ms | p95 7.1ms · 쿼리 6 | 첫 저장은 그 주 계획 upsert 포함 150ms(B12) |
| `GET /api/plan/monthly-summary` | 50ms | p95 1.0ms · 쿼리 2 | 10행 이하 SUM(B20) |
| `POST /api/plan/weekly/complete` | 100ms | p95 5.0ms · 쿼리 3 | upsert |

첫 `PATCH`는 따로 재지 않고 반복 `PATCH` p95 7.1ms로 대신했다. 첫 저장은 이번 주 행 넣기 한 문장이 더해질 뿐이다.

### 캐시 히트가 전제다 (FR-1 ~ FR-4)

| 항목 | 요구 |
|---|---|
| 외부 호출 (FR-1) | 요청 시 외부 지표 API를 부르지 않는다. plan에 외부 호출 0(grep `fetch(` · `axios`) |
| 밴드 계산 (FR-2) | 요청 시 밴드를 계산하지 않는다. 예측 뷰를 읽는다(`src/plan/infrastructure/PrismaBandReader.ts:108 · 113`) |
| 상한 (FR-3) | 250ms를 넘으면 캐시 전제가 깨진 것이다. 원인을 찾는다 |
| 최신값 (FR-4) | 자산마다 최신을 뷰 한 번으로 읽는다(`PrismaBandReader.ts:108`). N+1 0 |

### 김프 (FR-14)

| 항목 | 요구 |
|---|---|
| 실패 (FR-14) | 김프가 없거나 오래되면 `null`이고 금액은 유지한다(`src/plan/domain/policy/bandCard.ts:40-41`, 시험 `domain/__tests__/plan.test.ts:260`) |

### 읽을 때 채움 · 마감 (FR-23 · FR-24 · FR-27 · FR-28)

| 항목 | 요구 |
|---|---|
| 지난 주 마감 (FR-23 · FR-24) | 월요일 워커 없이 읽을 때 채운다(`SRV-REQ-020`). 마감은 사용자 루프 없이 한 문장이다(`infrastructure/PrismaExecutionStore.ts:56 · 70`) |
| 첫 저장 (FR-27) | 첫 저장의 그 주 계획 생성은 요청 안에서 1사용자분만 한다. 같은 유스케이스(`application/UpdatePlanSettings.ts:32-46`), 외부 호출 0 |
| 이번 달 합계 (FR-28) | 집계 표 · 캐시 없이 요청 시 SUM한다(`domain/policy/monthlySummary.ts:23-33`) |

### 트랜잭션 (FR-30 ~ FR-33)

| 항목 | 요구 |
|---|---|
| 범위 | 트랜잭션은 `application/UpdatePlanSettings.ts:35-41`(잠금 · 읽기 · 쓰기)뿐이다 |
| 밖 | 예측 읽기 · 주 채움은 트랜잭션 밖이다 |
| 위치 | `prisma.$transaction`은 `application`에서만 쓴다 |

### 인덱스 (FR-40 · FR-41)

| 항목 | 요구 |
|---|---|
| 인덱스 (FR-40) | `(user_id, week_of DESC)` — `prisma/migrations/20261119300100_plan_weekly/migration.sql:57`. 스냅샷 · GIN · status 인덱스는 대상 표가 없다 |
| 계획 (FR-41) | `EXPLAIN (ANALYZE, BUFFERS)` — `plan_settings` Index Scan 0.05ms · `weekly_plan_executions` Seq Scan 0.08~0.15ms(1~3페이지). `enable_seqscan = off`에서 `(user_id, week_of)`를 확인했다(루트 슬라이스 · `DB-REQ-013` 체크리스트) |

### 응답 크기 (FR-50 ~ FR-52)

| 항목 | 요구 |
|---|---|
| `items` (FR-50) | 자산 수만큼이다(현재 2개) |
| 실패 사례 (FR-51) | 3개 |
| 연속 (FR-52) | 집계값 `streak`만 담는다(`application/api/views.ts:74`). 12주 원본은 담지 않는다 |

### 수정 기록 (FR-63)

- 성능 수정 커밋에는 before/after 수치를 남긴다. 이번에는 성능 수정이 없고 실측만 했다.

### 선행 · 규칙

- 선행: `SRV-REQ-020`~`022` · `DB-REQ-016`.
- 규칙: `performance-server.md` · `performance-database.md`.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 본문은 "정리 2026-11-19 — FR 대조" 결과 기준이다. 판정 done.
  - 대체된 FR(본문에서 뺌): FR-5(`indicator` 공개 API 1회 — 성적 · 실패 사례가 같은 예측 행), FR-10 · 11 · 12 · 13 · 15(김프 TTL 30초 인메모리 캐시 · 3소스 병렬 · 1s 타임아웃 · 별도 엔드포인트 · 히트율 — 김프는 예측 배치가 저장하고 뷰 열로 온다), FR-20 · 21 · 22 · 25 · 26(`indicator-sync` 병렬 · 5s 타임아웃 · 백오프 3회 · LLM 워커와 다른 큐 · 실행 시간 — 예측 배치 `job_run`이 실행 시간을 남긴다), FR-42(GIN `signalTypes` — F004는 GIN을 쓰지 않는다), FR-60 · 61(`staleDays` → "그 주 예측 행 없음 → fallback"), FR-62(게이트 미렌더 카운터). FR-60 · 62의 주차별 실행 · 게이트 미렌더 카운터는 `OPS-001` FR-9로 범위 이동.
  - 옛 예산(폐기): `GET /api/plan/streak` 100ms · `GET /api/plan/kimchi-premium` 실시간 30초 캐시 · `GET /api/indicators` 50ms · `GET /api/indicators/:i/track-record` 30ms · `indicator-sync.worker` 지표당 2s · 총 10s · `weekly-plan.worker` 사용자당 200ms · 총 10s. 이 경로 셋은 `SRV-REQ-021` 머리 블록대로 없다.
  - 남은 것: FR-60 · 62 카운터는 배포 안 함(보낼 곳이 없음) — `OPS-001` FR-9 착수 시 닫힌다.
  - 배경: 2026-10-29 전수 조사 — F004 3종 게이트가 `IndicatorTrackRecord` · `signalTypes` GIN에 의존한다는 전제는 사실이 아니다(`SRV-REQ-024` FR-105 · 134 · 176, `GetCoachDetail.ts`).
  - 열린 질문(당시): 김프를 계획 응답에 넣을지 별도로 뺄지(별도가 안전, BFF가 병렬 호출), 지표 소스 5s 타임아웃 시 워커 총 10s, GIN 인덱스가 4행 표에서 실익이 있는가(`DB-REQ-016`).
  - 폐기 FR 번호(풀어쓴 목록): FR-11 · FR-12 · FR-13 · FR-15(김프), FR-21 · FR-22 · FR-25 · FR-26(워커), FR-31(김프 외부 3곳 트랜잭션 밖) · FR-32(수집 결과 저장만 짧은 트랜잭션 — 지금은 `UpdatePlanSettings`만 트랜잭션), FR-61(`staleDays` 분포).
  - 옛 표기: 경로 `/indicators` · `/kimchi-premium` · `/streak`, 요청 `GET /monthly-summary` · `PATCH /settings`, `EXPLAIN` 첨부(FR-41), 옛 응답 `hits` · `misses`(각 5개 이하), 워커 `weekly-plan`(마감 배치 UPDATE), 선행 `SRV-REQ-022`.
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 워커 · 김프 FR 대체 · p95 · 쿼리 수 · EXPLAIN 실측(첫 PATCH 는 반복 PATCH p95 7.1ms 로 대신) · 카운터는 `OPS-001` FR-9 로 범위 이동. to-do → done
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. 첫 저장·이번 달 합계 예산과 FR-27·28 추가(B12 · B20)
