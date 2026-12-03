---
id: DB-REQ-037
feature: F012
area: db
kind: SCHEMA
title: 저축 > 저축 목표 > 목표 표 스키마 정의
priority: high
labels: [스키마 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goals.md
---

## Summary

저축 목표 표를 정의한다.

목표는 이름, 템플릿, 목표 금액, 목표 날짜 또는 월 적립 계획, 이자 설정, 상태를 담는다. `savings` 스키마에 있고 Flyway 가 관리한다.

---

## Data Definition

### `goal`

| 컬럼 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | uuid | 필수 | 기본 키 |
| `user_id` | text | 필수 | 사용자 |
| `title` | text | 필수 | 이름 |
| `template` | text | 필수 | `wedding`, `housing`, `first_car`, `travel`, `emergency`, `childbirth`, `other` |
| `legacy_category` | text | 선택 | 옛 분류 원래 값. 예: 창업은 `template` 이 `other`, 여기에 `startup` |
| `target_amount` | numeric | 필수 | 0 초과 |
| `target_date` | date | 선택 | 목표 날짜 |
| `monthly_plan` | numeric | 선택 | 월 적립 계획. 0 초과 |
| `include_interest` | boolean | 필수 | 기본 false |
| `annual_rate` | numeric | 선택 | 세전 연 이율 0~30. 이자를 포함할 때만 |
| `scene_kind` | text | 선택 | 지금은 비어 있다 |
| `status` | text | 필수 | `active`(기본), `completed`, `paused` |
| `theme_color` | text | 선택 | 옛 값 보존 |
| `created_at` · `updated_at` · `completed_at` · `archived_at` | timestamptz | | 시각 |

- `target_date` 와 `monthly_plan` 중 하나는 있어야 한다.
- 인덱스: `(user_id, archived_at)`

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2 DB-REQ-037-02 · FR-3 DB-REQ-037-03 · FR-5·6·7 DB-REQ-037-04 · FR-4·8·9 범위 밖(DB-REQ-037-04) · FR-10 각 표 파일 · FR-11 DB-REQ-037-05. `FEATURE-012`, 짝 `SRV-REQ-045` · `FC-REQ-024`
- **2026-11-18**: 예측 내보내기 뷰 추가, 채점 사본 표(FR-4)는 만들지 않기로 함
- **2026-11-12**: 계정 삭제용 트리거 예외(V4)
- **2026-11-04**: 적립 출처 `source_ref`(V3)
- **2026-11-03**: 첫 구현(V1, V2), 도장과 엽서 표는 만들지 않기로 함, 옛 표 삭제
- **2026-10-30**: 처음 작성
