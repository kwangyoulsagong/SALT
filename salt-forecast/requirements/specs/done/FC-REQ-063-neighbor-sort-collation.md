---
id: FC-REQ-063
feature: F008
area: forecast
kind: PERF
title: "예측 > 온톨로지 이웃 함수 > 정렬 비용 성능 정의"
priority: medium
labels: [성능 정의, 예측]
created: 2026-12-04
---

## Summary

온톨로지 이웃 함수 두 개의 응답 시간을 다시 200ms 안으로 되돌리는 성능 기준을 정의한다.

언급 간선이 15만 개로 늘면서 실 DB 성능 시험 두 개가 문턱을 넘었다. 3홉 이웃의 p95 가 224ms, 일반 이웃 2홉의 허브(삼성전자)가 241ms 였다. 걷기와 펼치기는 30ms 정도이고, 나머지는 점마다 하나를 고르는 정렬이었다. 이 DB 의 정렬 규칙에서 문자열 비교가 느린 탓이다.

---

## Feature Description

### 기준

| 항목 | 기준 |
|---|---|
| 3홉 이웃 | 종목 200개 p95 200ms 미만 |
| 허브 2홉 | 언급이 가장 많은 종목 다섯, 두 함수 모두 각각 200ms 미만 |
| 결과 | 바꾸기 전과 같다. 시그니처와 반환 열도 같다 |
| 고침 | 점마다 하나를 고르는 묶음 키만 바이트 순서로 정렬한다. 같은 점 안에서 고르는 순서는 그대로 둔다 |

- 함수 정의는 서버 S5 전까지 서버 Prisma 마이그레이션으로 바꾼다(DB-REQ-136).

---

## Changelog

- **2026-12-04**: 새로 씀 · 구현 · done. 3홉 p95 224 → 25ms, 허브 2홉 일반 이웃 최대 241 → 101ms, 결과 3,488회 대조 다름 0. 검증 `salt-forecast/requirements/reports/checklists/FC-REQ-063.md`
- 구현: `salt-server/prisma/migrations/20261204150000_forecast_neighbors_collate_c/migration.sql`
  - 관련 문서: `FC-REQ-031` · `DB-REQ-136` · 루트 `requirements/specs/done/F008-neighbor-sort-collation-slice.md`
