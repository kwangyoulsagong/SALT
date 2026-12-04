---
id: DB-REQ-136
feature: F008
area: db
kind: MIGRATION
title: "예측 > 이웃 함수 > 묶음 정렬 바이트 순서 스키마 정의"
priority: medium
labels: [스키마 정의, 예측]
created: 2026-12-04
status: done
source: salt-forecast/requirements/specs/done/FC-REQ-063-neighbor-sort-collation.md
---

## Summary

이웃 함수 `forecast.f_agent_neighbors` 와 `forecast.f_neighbors` 의 정렬을 바꾸는 마이그레이션을 정의한다.

점마다 하나를 고르는 묶음 키만 바이트 순서(`COLLATE "C"`)로 정렬한다. 시그니처, 반환 열, 결과는 같고 출력 줄 순서만 바뀐다.

---

## Data Definition

| 항목 | 내용 |
|---|---|
| 대상 | `forecast.f_agent_neighbors`(서버 코치가 읽는 계약, DB-REQ-045), `forecast.f_neighbors` |
| 방식 | 함수 둘을 `CREATE OR REPLACE` |
| 바뀌는 것 | `DISTINCT ON` 의 묶음 키 `entity` 와 그 정렬만 `COLLATE "C"`. 같은 점 안에서 고르는 순서(관계 · 앞 점)는 그대로 |
| 안 바뀌는 것 | 시그니처, 반환 열, 결과 집합. 서버 코드(서버 읽기는 자기 정렬로 읽는다) |
| 표와 인덱스 | 바꾸지 않는다 |
| 마이그레이션 | `20261204150000_forecast_neighbors_collate_c` |
| 되돌리기 | `20261202170000` 의 본문으로 `CREATE OR REPLACE`. 데이터 손실 없음 |

---

## Changelog

- **2026-12-04**: 새로 씀 · 적용 · done. 검증 `salt-server/requirements/reports/checklists/DB-REQ-136.md`
- 구현: `salt-server/prisma/migrations/20261204150000_forecast_neighbors_collate_c/migration.sql`
