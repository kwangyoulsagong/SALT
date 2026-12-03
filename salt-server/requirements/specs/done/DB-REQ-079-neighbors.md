---
id: DB-REQ-079
split_from: DB-REQ-045
feature: F008
area: db
kind: MIGRATION
title: 예측 > 에이전트 도구 계약 > 이웃 함수 스키마 정의
priority: medium
labels: [스키마 정의, 예측]
created: 2026-11-18
revised: 2026-12-03
status: done
source: salt-forecast/requirements/specs/in-progress/FC-REQ-023-forecast-agent-tool-contract.md (FR-1 · 2 · 6)
---

## Summary

한 종목에서 관계를 따라가 이웃을 돌려주는 두 함수를 정의한다.

`f_agent_neighbors` 는 이름 있는 대상(종목, 회사, 업종, 기관, 정책)만 홉 수와 연결 근거와 함께 돌려준다. `f_neighbors` 는 같은 걸음을 하되 시장 전체에서 시작하면 한 홉만 간다.

---

## Data Definition

### `forecast.f_agent_neighbors(start_id, depth, as_of)`

| 반환 컬럼 | 설명 |
|---|---|
| `entity` · `kind` · `name` | 이웃의 id, 종류, 대표 이름 |
| `hop` | 몇 홉 떨어졌는지 |
| `via_predicate` · `via_entity` | 어떤 관계로, 앞 홉의 어느 대상에서 왔는지 |
| `source_kind` · `available_at` | 근거 출처와 알게 된 시각 |
| `shared_documents` | 시작 종목과 함께 언급된 문서 수. 없으면 0 |

| 규칙 | 값 |
|---|---|
| 최대 홉 | 3 |
| 시장 전체(`asset:market:*`) | 중간에 지나가지 않는다 |
| 언급 관계 | 관문 통과 시장만, 확신 0.5 이상, 최근 30일 |
| 결과에서 빼는 것 | 문서, 사건, 다른 대상에 합쳐진 것 |
| 기준 시각 | `available_at <= as_of` 이고 유효 기간 안 |

- 관문에 못 미치면 `shared_documents` 는 0이다.

### `forecast.f_neighbors(start_id, depth, as_of)`

| 반환 컬럼 | 설명 |
|---|---|
| `entity` · `hop` · `via_predicate` · `via_entity` | 이웃과 연결 근거 |

| 규칙 | 값 |
|---|---|
| 최대 홉 | 3 |
| 시장 전체에서 시작 | 1홉(소속)만 |
| 펼치는 방식 | 앞 홉 대상에서 관계 표를 바로 읽는다 |

### 성능

| 대상 | 기준과 실측(2026-11-18) |
|---|---|
| 에이전트 이웃 2홉 | p95 200ms 미만. 실데이터 200종목 4ms, 3홉 38ms, 관계가 가장 많은 종목 2홉 28ms |
| `f_neighbors` 3홉 | p95 2.4초에서 33ms |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2·6 DB-REQ-079 · FR-3·4 DB-REQ-080 · FR-5 DB-REQ-081. 짝 `FC-REQ-023`, 읽는 쪽 `SRV-REQ-059`
- **2026-11-18**: 처음 작성, 이웃 함수 성능 수정(`20261118200100`)
