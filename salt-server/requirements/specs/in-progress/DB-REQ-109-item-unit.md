---
id: DB-REQ-109
split_from: DB-REQ-037
feature: F012
area: db
kind: SCHEMA
title: 저축 > 저축 목표 > 실물 단위 표 스키마 정의
priority: high
labels: [스키마 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
---

## Summary

모은 돈을 물건 수로 바꿔 보여 주는 단위 표를 정의한다.

예를 들어 `제주 왕복 120,000원` 같은 단위를 담는다. 지금은 사용자가 만든 단위만 쓴다.

---

## Data Definition

### `item_unit`(`V2__item_unit.sql`)

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid | 기본 키 |
| `user_id` · `goal_id` | text · uuid | 사용자 단위. 본인만 본다 |
| `template` · `source` · `as_of` | text · text · date | 템플릿 단위의 출처와 기준일 |
| `name` | text | 1~30자 |
| `unit_price` | numeric | 0 초과 |
| `created_at` | timestamptz | 생성 시각 |

- `user_id` 와 `goal_id` 를 채우거나 `template`, `source`, `as_of` 를 채운다. 둘 중 하나만.
- 인덱스: `(user_id, goal_id, created_at)`
- 템플릿 단위 행은 아직 없다(출처 대조 전).

### 만들지 않는 표

| 표 | 대신 |
|---|---|
| `stamp` | 도장 수는 1 + 직접 넣은 적립 수로 센다 |
| `postcard` | 걸린 날과 적립 횟수는 `goal` 과 `deposit` 에서 계산한다. 사진 열이 필요해지면 만든다 |
| `projection_score_cache` | 서버가 예측 집계 뷰를 요청 때 읽는다 |
| `shared_goal_member` · `reaction` | 공동 목표와 함께 뒤로 미룸 |
| `policy_param_copy` | 제도 값 사본은 뒤로 미룸 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2 DB-REQ-107 · FR-3 DB-REQ-108 · FR-5·6·7 DB-REQ-109 · FR-4·8·9 범위 밖(DB-REQ-109) · FR-10 각 표 파일 · FR-11 DB-REQ-110. `FEATURE-012`, 짝 `SRV-REQ-045` · `FC-REQ-024`
- **2026-11-18**: 예측 내보내기 뷰 추가, 채점 사본 표(FR-4)는 만들지 않기로 함
- **2026-11-12**: 계정 삭제용 트리거 예외(V4)
- **2026-11-04**: 적립 출처 `source_ref`(V3)
- **2026-11-03**: 첫 구현(V1, V2), 도장과 엽서 표는 만들지 않기로 함, 옛 표 삭제
- **2026-10-30**: 처음 작성
