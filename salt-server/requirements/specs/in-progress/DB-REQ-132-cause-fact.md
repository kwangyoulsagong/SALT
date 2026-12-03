---
id: DB-REQ-132
split_from: DB-REQ-043
feature: F017
area: db
kind: MIGRATION
title: "코치 > 원인 스냅샷과 추출 사실 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-11-10
revised: 2026-12-03
status: in-progress (2026-11-10 FR-6 출처 라벨 · 2026-11-11 FR-3 기저율 · FR-7 점검 원장 · FR-1 해설 스냅샷 · FR-6 등급 · FR-2 단타 확률(단계 5) · 2026-11-12 FR-4 소식 태그(단계 6) — 나머지 to-do)
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

패널이 보인 원인을 남기는 `cause_snapshot` 과 원문에서 뽑은 사실 `extracted_fact` 를 정의한다.

둘 다 사용자 열이 없고, 원인 스냅샷은 덧붙이기만 한다.

---

## Data Definition

### cause_snapshot

| 컬럼 | 타입 |
|---|---|
| `id` | text, PK |
| `market` | `kr`, `crypto` |
| `symbol`, `trade_date`, `fingerprint` | |
| `top_kind` | text |
| `top_strength` | `likely`, `possible`, `none` |
| `change_rate` | 그날 등락(%) |
| `split` | jsonb |
| `candidates` | jsonb. 원인 후보 |
| `captured_at` | timestamptz |

| 제약과 인덱스 | |
|---|---|
| 유일 | `(market, symbol, trade_date, fingerprint)` |
| 인덱스 | `cause_snapshot_day_idx (market, trade_date)` |
| 변경 | `cause_snapshot_immutable` 트리거 |
| 뷰 | `public.v_cause_snapshot_export` |
| 마이그레이션 | `20261116200000_cause_snapshot` |

### extracted_fact

| 컬럼 | 설명 |
|---|---|
| `source_kind` | `disclosure`, `article` |
| `source_key` | 원문 키 |
| `symbols` | text[] |
| `who`, `what` | |
| `amount`, `unit`, `compared_to`, `when_text` | null 가능 |
| `event_kind` | 사건 종류 |
| `published_at`, `available_at` | |
| `source_url`, `source_name`, `extractor_version` | |

| 제약과 인덱스 | |
|---|---|
| 유일 | `(source_kind, source_key, what)` |
| 인덱스 | `symbols` GIN, `available_at` |

- 기사 문장 열은 없다(`ADR-009`).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-8, FR-9 이 파일
