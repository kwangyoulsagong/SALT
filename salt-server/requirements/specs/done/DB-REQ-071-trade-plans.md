---
id: DB-REQ-071
split_from: DB-REQ-031
feature: F009
area: db
kind: SCHEMA
title: "코치 > 거래 계획 표 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

진입 전 거래 계획을 담는 `trade_plans` 표를 정의한다.

손절가, 목표가, 계획 수량, 한 줄 이유, 체크리스트 기록을 거래와 연결해 저장한다.

---

## Data Definition

### trade_plans

| 칼럼 | 내용 |
|---|---|
| `user_id` | 사용자(외래 키 없음) |
| `transaction_id` | 선택. `portfolio_transactions` 참조, 거래를 지우면 `NULL` |
| `symbol`, `side` | 종목, `buy` 또는 `sell` |
| `stop_price`, `target_price` | 선택, Decimal(38,10) |
| `planned_quantity` | 선택, Decimal(38,18) |
| `thesis`, `invalidation` | 한 줄 이유, 무효화 조건 |
| `review_at` | 다시 볼 시각 |
| `probability_up` | 사용자가 적은 오를 확률 0~1 |
| `checklist` | 선택, jsonb `{shown, checked}`. 조회 조건으로 쓰지 않는다 |
| `planned_at` | 계획 시각 |
| `sample_origin` | `live`, `backtest`, `synthetic`. 기본값 없음 |
| `adherence_label`, `adherence_evaluated_at`, `user_adherence_label` | 준수 판정과 사용자 수정 |
| `created_at`, `updated_at` | 생성, 수정 시각 |

- `adherence_label` 값: `honored`, `stop_not_honored`, `stop_slipped`, `size_exceeded`
- CHECK: `side`, `sample_origin` 값, `probability_up` 0~1, 가격과 수량은 양수

### 인덱스

| 인덱스 | 용도 |
|---|---|
| `(user_id, symbol, planned_at DESC)` | 종목별 최근 계획 |
| `(transaction_id)` | 거래에서 계획 찾기 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `DB-REQ-031` 첫 파일의 대응 줄 참고
