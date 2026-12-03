---
id: DB-REQ-047
feature: OPS
area: db
kind: MIGRATION
title: "수집 > 스케줄 회차 실행 원장 스키마 정의"
priority: high
labels: [스키마 정의, 수집]
created: 2026-12-02
revised: 2026-12-03
status: in-progress
source: SRV-REQ-066
---

## Summary

스케줄 회차의 실행 원장 표 `collector_run` 을 정의한다. `SRV-REQ-066` 의 저장 몫이다.

회차마다 한 행이고, 30초마다 모아 한 문장으로 쓴다. 보존은 30일. 사람 행이 아니라 `user_id` 가 없다(`userRows` 대상 아님). 시각은 `timestamptz` 로, 기존 수집 표의 UTC 벽시계 `timestamp` 와 달리 세션 시간대(서울)에 흔들리지 않는다(`OPS-006` 조사).

## Data Definition

### collector_run (FR-1)

상태: done(`20261202150000_collector_run`).

| 컬럼 | 설명 |
|---|---|
| `id` · `job` · `process` | 회차 · 작업 · 프로세스 |
| `started_at` · `finished_at` · `duration_ms` | 시작 · 끝 · 걸린 시간 |
| `status` | CHECK(ok · failed · skipped) |
| `rows` | 쓴 행 수 |
| `cursor_before` · `cursor_after` · `remaining` | 진행 위치 · 남은 양 |
| `note` · `error` | 메모 · 오류 |

### 인덱스 (FR-2)

상태: done.

| 인덱스 | 쓰임 |
|---|---|
| `(job, finished_at DESC)` | 작업별 최근 회차 |
| `(finished_at)` | 정리 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 확인: `prisma migrate deploy` 적용 · `prisma generate` · 마이그레이션 모양 시험(`runLedger.test.ts`) / 되돌리기 — 새 표 하나라 `DROP TABLE collector_run` 이 전부(기존 표 변경 0)
- **2026-12-02**: 신규 · 적용
