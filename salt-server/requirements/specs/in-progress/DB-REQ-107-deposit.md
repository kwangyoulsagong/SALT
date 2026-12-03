---
id: DB-REQ-107
split_from: DB-REQ-037
feature: F012
area: db
kind: SCHEMA
title: 저축 > 저축 목표 > 적립 표 스키마 정의
priority: high
labels: [스키마 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
---

## Summary

목표에 넣은 적립 기록 표를 정의한다.

한 행은 한 번의 적립이고, 직접 넣은 돈, 챌린지로 아낀 돈, 옛 잔액을 출처로 구분한다.

---

## Data Definition

### `deposit`

| 컬럼 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | uuid | 필수 | 기본 키 |
| `goal_id` | uuid | 필수 | `goal` 참조 |
| `user_id` | text | 필수 | 사용자 |
| `amount` | numeric | 필수 | 0 초과 |
| `deposited_on` | date | 필수 | 사용자 달력(KST) 날짜. 월 집계 기준 |
| `note` | text | 선택 | 메모 |
| `split_group_id` | uuid | 선택 | 여러 목표에 나눠 넣은 한 묶음 |
| `source` | text | 필수 | `manual`, `saved_by_challenge`, `imported_balance`(거래 없이 남아 있던 옛 잔액) |
| `source_ref` | uuid | 선택 | 가계부 아낀 돈 id. 외래 키 없음 |
| `created_at` | timestamptz | 필수 | 생성 시각 |

| 제약 | 내용 |
|---|---|
| `deposit_source_ref_kind` | `source_ref` 가 있으면 `source = 'saved_by_challenge'` |
| `deposit_source_ref_key` | `source_ref` 유일(같은 아낀 돈은 한 번만). 빈 값끼리는 겹치지 않는다 |

- 인덱스: `(goal_id, deposited_on)`, `(user_id, goal_id)`

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2 DB-REQ-107 · FR-3 DB-REQ-108 · FR-5·6·7 DB-REQ-109 · FR-4·8·9 범위 밖(DB-REQ-109) · FR-10 각 표 파일 · FR-11 DB-REQ-110. `FEATURE-012`, 짝 `SRV-REQ-045` · `FC-REQ-024`
- **2026-11-18**: 예측 내보내기 뷰 추가, 채점 사본 표(FR-4)는 만들지 않기로 함
- **2026-11-12**: 계정 삭제용 트리거 예외(V4)
- **2026-11-04**: 적립 출처 `source_ref`(V3)
- **2026-11-03**: 첫 구현(V1, V2), 도장과 엽서 표는 만들지 않기로 함, 옛 표 삭제
- **2026-10-30**: 처음 작성
