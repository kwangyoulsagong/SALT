---
id: DB-REQ-048
feature: F008
area: db
kind: MIGRATION
title: "예측 > 이웃 함수 마지막 홉 읽기 개선 스키마 정의"
priority: high
labels: [스키마 정의, 예측]
created: 2026-12-02
revised: 2026-12-03
status: done
source: salt-forecast/requirements/specs/done/FC-REQ-031-F008-HUB-NEIGHBORS-PERF.md
---

## Summary

이웃 함수 둘(`forecast.f_agent_neighbors` · `forecast.f_neighbors`)의 본문을 다시 쓴다. `FC-REQ-031` 의 DDL 몫이다.

점 집합 조인을 펼침 밖으로 빼고 마지막 홉을 한 번만 읽게 한다. 결과는 같다.

## Data Definition

### 함수 본문 교체 (FR-1)

상태: done(적용 2026-12-02). 마이그레이션 `20261202170000_forecast_neighbors_last_hop`.

| 항목 | 내용 |
|---|---|
| 대상 | `forecast.f_agent_neighbors`(서버 coach `PrismaAgentToolReader` 가 읽는 계약 — `DB-REQ-045`) · `forecast.f_neighbors` |
| 방식 | 함수 둘 `CREATE OR REPLACE` |
| 바뀌는 것 | 펼침 `step` MATERIALIZED · 점 집합과 한 번 조인 · 걸음은 마지막 홉 앞까지 |
| 안 바뀌는 것 | 시그니처 · 반환 열 · 결과. 서버 코드 변경 0 |
| 표 · 인덱스 | 변경 0 — 관계 표는 이미 기본 키 · `(object, predicate)` 인덱스로 읽고 있었다. 느린 곳은 CTE 끼리의 조인 |
| 되돌리기 | 앞 마이그레이션 본문(`20261118200000` · `20261118200100`)으로 `CREATE OR REPLACE`. 데이터 손실 없음 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 확인: `prisma migrate deploy` 적용(이 마이그레이션 하나만 대기 중이었다) · 함수 외 DDL 0 / 결과 대조 — 적용 뒤 실제 함수 vs 옛 본문, 두 함수 각 320회 diff 0(`FC-REQ-031` 체크리스트)
- **2026-12-02**: 신규 · 적용 · done(`fix/fc-req-031-hub-neighbors-perf`)
