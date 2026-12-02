---
id: DB-REQ-047
feature: OPS
area: db
kind: MIGRATION
title: "collector_run — 스케줄 회차 실행 원장 표"
priority: high
created: 2026-12-02
status: in-progress
source: SRV-REQ-066
---

## Summary

`SRV-REQ-066` 의 저장 몫. 회차마다 한 행 · 30초마다 모아 한 문장으로 쓴다 · 보존 30일. 사람 행 아님(user_id 없음 — `userRows` 대상 아님).
시각은 `timestamptz` — 기존 수집 표의 UTC 벽시계 `timestamp` 와 달리 세션 시간대(서울)에 흔들리지 않게(`OPS-006` 조사).

## FR

| FR | 내용 | 상태 |
|---|---|---|
| FR-1 | `collector_run(id, job, process, started_at, finished_at, status, duration_ms, rows, cursor_before, cursor_after, remaining, note, error)` · `status` CHECK(ok · failed · skipped) | done(`20261202150000_collector_run`) |
| FR-2 | 인덱스 `(job, finished_at DESC)`(작업별 최근 회차) · `(finished_at)`(정리) | done |

## Acceptance Criteria

- [x] `prisma migrate deploy` 적용 · `prisma generate` · 마이그레이션 모양 시험(`runLedger.test.ts`)
- [x] 되돌리기 — 새 표 하나라 `DROP TABLE collector_run` 이 전부(기존 표 변경 0)

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-12-02 | 신규 · 적용 |
