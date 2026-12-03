---
id: DB-REQ-108
split_from: DB-REQ-037
feature: F012
area: db
kind: SCHEMA
title: 저축 > 저축 목표 > 도달 구간 기록 표 스키마 정의
priority: high
labels: [스키마 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
---

## Summary

언제 목표에 닿을지 알려 준 구간을 남기는 표를 정의한다.

나중에 채점하기 위한 기록이라 고치거나 지울 수 없고, 화면은 읽지 않는다.

---

## Data Definition

### `projection_issued`

| 컬럼 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | uuid | 필수 | 기본 키 |
| `goal_id` | uuid | 필수 | 목표 |
| `issued_at` | timestamptz | 필수 | 발행 시각 |
| `method` | text | 필수 | `empirical_quantile`, `plan_only` |
| `p_low_date` · `p_high_date` | date | 선택 | 달 구간(그 달 1일). 늦은 쪽이 비면 열린 구간 |
| `plan_date` | date | 선택 | 계획상 날짜 |
| `reason` | text | 선택 | 예: 기록 부족 |
| `months_of_history` | integer | 필수 | 기록 개월 수 |

- 인덱스: `(goal_id, issued_at DESC)`
- 실패한 구간은 쓰지 않는다.

### 변경 막기

| 동작 | 결과 |
|---|---|
| UPDATE | 트리거로 실패 |
| DELETE | 트리거로 실패. 계정 삭제(`salt.erase` 켬)만 통과(V4) |

### 예측 내보내기 뷰 `v_projection_outcome_export`

| 항목 | 내용 |
|---|---|
| 열 | 발행 id, `sha256(user_id)`, 목표 해시, 날짜, 방법, 이유, 도달 달, 보관 달 |
| 없는 것 | 금액, 원래 id, 목표 이름 |
| 권한 | `svc_forecast` SELECT(V6) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2 DB-REQ-107 · FR-3 DB-REQ-108 · FR-5·6·7 DB-REQ-109 · FR-4·8·9 범위 밖(DB-REQ-109) · FR-10 각 표 파일 · FR-11 DB-REQ-110. `FEATURE-012`, 짝 `SRV-REQ-045` · `FC-REQ-024`
- **2026-11-18**: 예측 내보내기 뷰 추가, 채점 사본 표(FR-4)는 만들지 않기로 함
- **2026-11-12**: 계정 삭제용 트리거 예외(V4)
- **2026-11-04**: 적립 출처 `source_ref`(V3)
- **2026-11-03**: 첫 구현(V1, V2), 도장과 엽서 표는 만들지 않기로 함, 옛 표 삭제
- **2026-10-30**: 처음 작성
