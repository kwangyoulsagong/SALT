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

스케줄 회차의 실행 원장 표 `collector_run` 을 정의한다.

회차마다 한 행이고 30초마다 모아 한 문장으로 쓴다. 30일 보관한다. 사람 데이터가 아니라 `user_id` 가 없다(SRV-REQ-066).

---

## Data Definition

### collector_run

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | text | 회차 |
| `job` | text | 작업 이름 |
| `process` | text | `server` \| `news` |
| `started_at` | timestamptz(3) | 시작 |
| `finished_at` | timestamptz(3) | 끝 |
| `status` | text | `ok` \| `failed` \| `skipped`. CHECK 제약 |
| `duration_ms` | int | 걸린 시간 |
| `rows` | int, null | 새로 쓴 행 수 |
| `cursor_before` | text, null | 회차 시작 때 진행 위치 |
| `cursor_after` | text, null | 회차 끝 때 진행 위치 |
| `remaining` | int, null | 남은 양 |
| `note` | text, null | 메모 |
| `error` | text, null | 오류 |

- `skipped` 는 이전 회차가 아직 돌아 락에 막힌 경우다.
- 시각은 시간대를 담는 타입이다. 세션 시간대에 따라 값이 흔들리지 않는다.

### 인덱스

| 이름 | 컬럼 | 쓰임 |
|---|---|---|
| `collector_run_job_finished_idx` | `(job, finished_at DESC)` | 작업별 최근 회차 |
| `collector_run_finished_idx` | `(finished_at)` | 오래된 행 정리 |

### 마이그레이션

| 항목 | 내용 |
|---|---|
| 이름 | `20261202150000_collector_run` |
| 되돌리기 | `DROP TABLE collector_run`. 기존 표는 바뀌지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-2 모두 이 파일
- **2026-12-02**: 신규, 적용
