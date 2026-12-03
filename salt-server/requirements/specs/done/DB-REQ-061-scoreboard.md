---
id: DB-REQ-061
split_from: DB-REQ-020
feature: F004
area: db
kind: PERF
title: "코치 > 성적표와 상세 조립 성능 정의"
priority: high
labels: [성능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

성적표 집계와 코치 상세 조립의 조회 요구를 정의한다.

성적은 저장 추천 원장에서 DB 가 집계하고, 상세 한 번에 쿼리는 15개 이하다.

---

## Requirements

### 성적표

| 항목 | 요구 |
|---|---|
| 원천 | 저장 추천 스냅샷 원장(`SRV-REQ-024`) |
| 집계 | DB 가 한다 |
| 표본 | 20건까지 |
| 실패 사례 | 최근 3건 |

### 코치 상세

| 항목 | 요구 | 실측 |
|---|---|---|
| 쿼리 수 | 15개 이하 | 11 |
| 서버 p95 | 400ms 이하 | 5.0ms |
| BFF p95 | — | 9.1ms |

### 인덱스

| 대상 | 인덱스 |
|---|---|
| 생성 기록 | `coach_generation_logs (user_id, requested_at DESC)` |
| 추천 원장 | `(user_id, signal_type, outcome, judged_at DESC)` |
| 종목 판단 | `symbol_judgment_snapshots` 의 인덱스(DB-REQ-017) |

- 부분 인덱스는 두지 않는다. 대상 표가 작다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20~22, FR-30, FR-31, FR-61, FR-62 이 파일
