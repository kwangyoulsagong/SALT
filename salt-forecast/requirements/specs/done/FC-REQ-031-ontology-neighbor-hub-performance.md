---
id: FC-REQ-031
title: 예측 > 온톨로지 > 이웃 함수 허브 성능 정의
feature: F008
area: forecast
kind: FUNC
priority: high
status: done
created: 2026-12-02
source: salt-forecast/tests/store/test_agent_tools_asof.py::test_neighbors_on_hub_assets_stay_fast
labels: [성능 정의, forecast]
revised: 2026-12-03
---

## Summary

이웃 함수의 허브 시작점 응답 시간 조건을 정의한다.

`f_agent_neighbors` 와 `f_neighbors` 는 언급 관계가 쌓여도 허브 2홉 p95 200ms 안에 같은 결과를 돌려준다.

---

## Requirements

### 응답 시간

| 대상 | 기준 |
|---|---|
| 허브 2홉 p95(두 함수) | 200ms 안 |
| 허브가 아닌 시작점 | 느려지지 않는다 |
| 시험 | 두 함수 모두 허브 성능 시험을 둔다 |

- 예: 비트코인 2홉 p50 282ms → 76ms, 허브 2홉 p95 291ms → 82ms, 일반 이웃 허브 3홉 p95 2,251ms → 295ms.

---

### 질의 방식

- 펼친 줄을 먼저 모은 뒤(`MATERIALIZED`) 점 집합과 한 번만 해시 조인한다.
- 걸음은 마지막 홉 앞까지만 간다. 점 집합은 걸음과 펼침의 최소 홉이다.

---

### 결과와 계약

- 시그니처, 열, 행은 바꾸기 전과 같다. 서버 계약 변경은 없다.
- DDL 은 서버 마이그레이션 `20261202170000_forecast_neighbors_last_hop` 의 함수 교체 둘뿐이다. 표와 인덱스는 그대로다.
- 되돌릴 때는 앞 마이그레이션 본문으로 함수를 다시 만든다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~5 이 파일 (DB-REQ-048)
- **2026-12-02**: 작성, 구현, done
