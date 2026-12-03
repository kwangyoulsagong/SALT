---
id: FC-REQ-022
title: 예측 > 온톨로지 > 그래프 표와 시점 조회 스키마 정의
feature: F008
area: forecast
kind: DATA
priority: high
status: in-progress
created: 2026-10-30
source: requirements/decisions/ADR-007-forecast-ontology-schema-owner.md
labels: [스키마 정의, forecast]
revised: 2026-12-03
---

## Summary

온톨로지의 표와 시점 고정 조회 함수를 정의한다.

엔티티, 관계, 사실을 시점과 함께 저장하고 `available_at <= as_of` 인 것만 조회한다.

---

## Data Definition

### 표

| 표 | 컬럼 |
|---|---|
| `entity` | `id`, `kind`, `canonical_name`, `external_ids`, `merged_into`, `created_at` |
| `relation` | `subject`, `predicate`, `object`, `valid_from`, `valid_to`, `observed_at`, `available_at`, `ingested_at`, `source_kind`, `source_url`, `confidence` |
| `fact` | `entity`, `attribute`, `value_num`, `value_text`, `unit`, `valid_from`, `valid_to`, `observed_at`, `available_at`, `ingested_at`, `source_kind`, `source_url` |
| `entity_alias` | `entity`, `alias`, `alias_kind`, `source_kind`, `available_at`, `ingested_at` |

| 항목 | 값 |
|---|---|
| `kind` | asset, company, person, institution, wallet, event, document, sector, policy |
| `predicate` | issued, listed_as, holds, traded, mentions, affects, belongs_to, regulates |

---

### 조회 함수

| 함수 | 내용 |
|---|---|
| `f_fact_asof(as_of, entity?)` | 시점의 사실 |
| `f_relation_asof(as_of)` | 시점의 관계 |
| `f_neighbors(id, depth ≤ 3, as_of)` | 이웃. 시장 엔티티는 돌려주되 지나가지 않고, 허브에서 시작하면 1홉만 |

- `ingested_at` 은 감사용이고 시점 거르기에는 쓰지 않는다.
- DDL 은 서버 Prisma 에 있다(FC-REQ-025 전까지).
- 3홉 p95 는 200ms 이하다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4, FR-7 이 파일 · FR-5~6, FR-16 FC-REQ-022-02 · FR-10~12 FC-REQ-022-03 · FR-13~15 FC-REQ-022-04 · FR-17, FR-18 추가 안 함
- **2026-11-21**: 수급 사실 관측 시각을 그날 마감으로
- **2026-11-18**: 품질 관문 표 추가, 3홉 성능 복구
- **2026-11-16**: FR-1~7, FR-10~14, FR-16 구현, 시장 엔티티 3홉 폭발과 코인 id 결함 수정
- **2026-11-13**: v4 재설계로 FR-13~16 추가
- **2026-10-30**: 작성, 시점 기준을 `available_at` 으로 정정
