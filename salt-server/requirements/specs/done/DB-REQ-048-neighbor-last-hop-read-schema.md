---
id: DB-REQ-048
feature: F008
area: db
kind: MIGRATION
title: "예측 > 이웃 함수 > 마지막 홉 읽기 개선 스키마 정의"
priority: high
labels: [스키마 정의, 예측]
created: 2026-12-02
revised: 2026-12-03
status: done
source: salt-forecast/requirements/specs/done/FC-REQ-031-ontology-neighbor-hub-performance.md
---

## Summary

이웃 함수 `forecast.f_agent_neighbors` 와 `forecast.f_neighbors` 의 본문을 바꾸는 마이그레이션을 정의한다.

점 집합 조인을 펼침 밖으로 빼고 마지막 홉을 한 번만 읽는다. 시그니처, 반환 열, 결과는 같다.

---

## Data Definition

| 항목 | 내용 |
|---|---|
| 대상 | `forecast.f_agent_neighbors`(서버 코치가 읽는 계약, DB-REQ-045), `forecast.f_neighbors` |
| 방식 | 함수 둘을 `CREATE OR REPLACE` |
| 바뀌는 것 | 펼침 단계 `step` 을 `MATERIALIZED` 로 두고, 점 집합과 한 번 조인하고, 걸음은 마지막 홉 앞까지만 간다 |
| 안 바뀌는 것 | 시그니처, 반환 열, 결과. 서버 코드 |
| 표와 인덱스 | 바꾸지 않는다 |
| 마이그레이션 | `20261202170000_forecast_neighbors_last_hop` |
| 되돌리기 | `20261118200000`, `20261118200100` 의 본문으로 `CREATE OR REPLACE`. 데이터 손실 없음 |

- 두 함수를 각각 320회 불러 옛 본문과 결과가 같음을 확인했다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일
- **2026-12-02**: 신규, 적용 완료(`FC-REQ-031`)
