---
id: FC-REQ-031
feature: F008
area: forecast
kind: FUNC
title: "이웃 함수 허브 성능 — 데이터가 늘어 깨진 2홉 200ms 를 결과 그대로 되찾는다"
priority: high
status: done
created: 2026-12-02
source: salt-forecast/tests/store/test_agent_tools_asof.py::test_neighbors_on_hub_assets_stay_fast
---

## Summary

실 DB 성능 시험 `test_neighbors_on_hub_assets_stay_fast` 가 깨졌다 — `f_agent_neighbors(asset:crypto:BTC, 2홉)` 290ms > 200ms
(`ontology.md` §6 기록은 2026-11-18 허브 2홉 28ms). 코드 변경 0, 30일 언급 간선이 늘었다(관계 10.3만 · 언급 7.9만).
같은 모양의 `f_neighbors`(일반 이웃)도 허브 2홉 440ms · 3홉 p95 2.3초로 같이 깨져 있었다(시험이 허브를 안 봐서 몰랐다).

원인은 `EXPLAIN (ANALYZE, BUFFERS)` 로 찾았다 — "어디서 왔나"를 펼치는 LATERAL 안에서 점 집합(`first` CTE)과 조인해,
플래너가 앞 홉 점마다(2,292회) 펼친 두 줄로 해시를 만들고 점 집합 2,346행을 처음부터 다시 훑었다(541만 행 — 점 수²).
점 수가 30일 언급 수에 비례하니 언급이 쌓일수록 제곱으로 느려졌다. 인덱스 문제가 아니다(관계 표는 전부 인덱스로 읽었다).

## FR

| FR | 내용 | 상태 |
|---|---|---|
| FR-1 | 펼친 줄을 먼저 모으고(`step` MATERIALIZED) 점 집합과 **한 번** 해시 조인 — 두 함수 같은 고침 | done 2026-12-02 |
| FR-2 | 걸음(`walk`)은 마지막 홉 앞까지만 — 마지막 홉은 펼침이 같은 점에서 같은 관계를 읽어 낸다(같은 읽기 두 번 제거). 점 집합 = 걸음 ∪ 펼침의 최소 홉 | done |
| FR-3 | **결과 그대로** — 시그니처 · 열 · 행 같음. 서버 `PrismaAgentToolReader` 계약 변경 0. 바꾸기 전 본문과 실 DB 대조(`performance.md` §5) | done — 두 함수 각 320회 diff 0 |
| FR-4 | 허브 성능 시험을 `f_neighbors` 로 넓힌다(같은 원인이 한쪽에만 고쳐져 있지 않게) | done |
| FR-5 | DDL 은 서버 Prisma 마이그레이션 `20261202170000_forecast_neighbors_last_hop`(`DB-REQ-048`) — `CREATE OR REPLACE FUNCTION` 둘뿐 | done — 적용 |

## Acceptance Criteria

- [x] `test_neighbors_on_hub_assets_stay_fast` 3회 연속 통과(에이전트 · 일반 이웃 둘 다)
- [x] 허브 2홉 p95 200ms 안, 허브 아닌 시작점 회귀 0(체크리스트 표 — 20회 이상)
- [x] 바꾸기 전 · 뒤 결과 바이트 대조 — 시작점 40(허브 5 · 종목 25 · 업종 · 회사 · 기관 8 · 시장 2) × 깊이 0~3 × as-of 둘
- [x] 표 · 인덱스 변경 0 · 되돌리기 = 앞 마이그레이션 본문으로 `CREATE OR REPLACE`

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-12-02 | 신규 · 구현 · done(`fix/fc-req-031-hub-neighbors-perf`, 루트 `requirements/specs/done/F008-hub-neighbors-perf-slice.md`) — 비트코인 2홉 p50 282 → 76ms · 허브 2홉 p95 291 → 82ms · 일반 이웃 허브 3홉 p95 2,251 → 295ms. 결과 diff 0 |
