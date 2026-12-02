---
id: SLICE-F008-HUB-NEIGHBORS-PERF
title: "F008 — 이웃 함수 허브 성능: 데이터가 늘어 깨진 2홉 200ms 를 결과 그대로 되찾는다"
priority: high
labels: [F008, forecast, db, slice, performance]
created: 2026-12-02
status: done
---

## Summary

실 DB 성능 시험 `test_neighbors_on_hub_assets_stay_fast` 실패 — `f_agent_neighbors(asset:crypto:BTC, 2홉)` 290ms > 200ms. 코드 변경 0, 30일 언급이 늘었다.
브랜치 `fix/fc-req-031-hub-neighbors-perf`. 원인은 CTE 끼리의 조인이 앞 홉 점 반복 안쪽에 있던 것(점 수², EXPLAIN 541만 행) — 인덱스가 아니다.

## 범위

| REQ | 이번 몫 |
|---|---|
| `FC-REQ-031` | 원인 · 고침 둘(펼침을 모은 뒤 한 번 조인 · 걸음은 마지막 홉 앞까지) · 결과 대조 · 시험 넓힘 |
| `DB-REQ-048` | 마이그레이션 `20261202170000_forecast_neighbors_last_hop` — `CREATE OR REPLACE FUNCTION` 둘(적용함) |
| `FC-REQ-023` | 계약 시험 파일 몫 — 허브 시험을 `f_neighbors` 로 넓힘(계약 · 열 변경 0) |

## 판단 — 리뷰가 볼 곳

1. **인덱스를 더하지 않았다** — 관계 표는 이미 전부 인덱스로 읽혔다. 느린 곳은 `first` CTE(행 추정 200)를 플래너가 LATERAL 반복 안에서 다시 훑은 것. 구조로 고쳤다
2. **걸음을 마지막 홉 앞에서 멈춘다** — 마지막 홉 점 집합 = 펼침이 같은 관계로 내는 집합(최소 홉이 바뀌는 점은 앞 홉에서 이미 잡힌다). 논리로 같음을 보였지만 허브 · 시장 허브 · 깊이 0 경계가 있어 실 DB 대조로 닫았다
3. **서버 계약 그대로** — 시그니처 · 열 · 결과 같음. `PrismaAgentToolReader` 변경 0 · 서버 재기동 불필요(함수만 바뀜)
4. **버린 안** — 같이 언급을 문서별 탐색으로 강제(`OFFSET 0`)하면 허브마다 20ms 느렸다

## 결과

| | 전 p95 | 뒤 p95 |
|---|---|---|
| `f_agent_neighbors` 허브 2홉(25회) | 291ms | 82ms |
| `f_neighbors` 허브 2홉(25회) | 454ms | 83ms |
| `f_neighbors` 허브 3홉(20회) | 2,251ms | 295ms |
| 허브 아닌 2 · 3홉 | 1.6 · 30.5ms | 1.3 · 24.3ms |

결과 대조: 시작점 40 × 깊이 0~3 × as-of 둘, 두 함수 각 320회 diff 0(적용 전 임시 SQL · 적용 뒤 실제 함수 둘 다). 검증 `requirements/reports/checklists/F008-hub-neighbors-perf.md`.
