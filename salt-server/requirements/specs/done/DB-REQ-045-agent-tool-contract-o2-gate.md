---
id: DB-REQ-045
feature: F008
area: db
kind: MIGRATION
title: 예측 > 에이전트 도구 계약 > O2 관문 표 스키마 정의
priority: medium
labels: [스키마 정의, 예측]
created: 2026-11-18
revised: 2026-12-03
status: done
source: salt-forecast/requirements/specs/in-progress/FC-REQ-023-forecast-agent-tool-contract.md (FR-1 · 2 · 6)
---

## Summary

에이전트 도구가 언급 관계를 써도 되는지 가리는 관문 표와 판정 함수를 정의한다.

예측 작업이 시장별로 검사 결과를 한 행씩 쌓고, 기준 시각 이전의 마지막 행이 통과일 때만 도구가 언급 관계를 읽는다. 마이그레이션은 `20261118200000_forecast_agent_tools` 이고 추가만 한다.

---

## Data Definition

### `forecast.ontology_quality_gate`

| 컬럼 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `checked_at` | timestamptz | 필수 | 검사 시각. 기본 키 |
| `market` | text | 필수 | `kr` 또는 `crypto`. 기본 키 |
| `precision` | double precision | 필수 | 정밀도 |
| `recall` | double precision | 필수 | 재현율 |
| `ok` | boolean | 필수 | 통과 여부 |
| `labels` | text | 필수 | 라벨 파일 이름(경로 아님) |

### `forecast.f_agent_mentions_ok(market, as_of)` → boolean

| 경우 | 결과 |
|---|---|
| `as_of` 이전 마지막 행이 `ok` | `true` |
| 마지막 행이 `ok` 아님 | `false` |
| 행이 없음 | `false` |

### 읽고 쓰는 쪽

| 항목 | 내용 |
|---|---|
| 쓰기 | `salt-forecast` 만 |
| 읽기 | 서버 coach 의 에이전트 도구(SRV-REQ-059) |
| DDL 주인 | 서버 S5 전까지 `salt-server/prisma` |
| 사용자 열 | 없음 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2·6 DB-REQ-079 · FR-3·4 DB-REQ-080 · FR-5 DB-REQ-081. 짝 `FC-REQ-023`, 읽는 쪽 `SRV-REQ-059`
- **2026-11-18**: 처음 작성, 이웃 함수 성능 수정(`20261118200100`)
