---
id: DB-REQ-097
split_from: DB-REQ-021
feature: F006
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-006-coach-conversation-ia-feature.md
title: "코치 > PC 패널 배치 스키마 정의"
priority: critical
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

PC 에서 사용자가 바꾼 패널 배치를 저장하는 `panel_layouts` 표를 정의한다.

사용자와 화면 종류마다 한 행이고, 배치는 통째로 JSON 하나다.

---

## Data Definition

### panel_layouts

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | string | 사용자 |
| `surface` | string | `pc` 하나 |
| `tree_json` | json | 화면 분할 배치의 사본. 검색 조건으로 쓰지 않는다 |
| `updated_at` | datetime | 갱신 시각 |

---

### 제약 · 저장

| 항목 | 값 |
|---|---|
| 유일 키 | `(user_id, surface)` |
| CHECK | `surface IN ('pc')` |
| CHECK | `octet_length(tree_json::text) <= 32768` |
| 서버 상한 | 16KB |
| 구조 검사 | 서버는 하지 않는다. 형식은 프론트가 정한다 |
| 저장 | `ON CONFLICT (user_id, surface) DO UPDATE` 한 문장. 동시 2건도 1행 |
| 저장 실패 | 화면은 기본 배치로 동작한다 |
| 데이터 등급 | `record`, 계정 삭제 목록에 포함 |
| 마이그레이션 | `20261119100000_panel_layout` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-021 의 Changelog 에 대응표가 있다
