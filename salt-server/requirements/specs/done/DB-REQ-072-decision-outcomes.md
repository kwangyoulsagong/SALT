---
id: DB-REQ-072
split_from: DB-REQ-031
feature: F009
area: db
kind: SCHEMA
title: "코치 > 결정 결과 표 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

청산한 거래의 결과를 담는 `decision_outcomes` 표를 정의한다.

청산 거래마다 한 행이며, 보유 기간, 순손익, 준수 라벨, 태그를 저장한다.

---

## Data Definition

### decision_outcomes

| 칼럼 | 내용 |
|---|---|
| `closing_transaction_id` | 유일. 거래를 지우면 함께 지운다 |
| `plan_id` | 선택. 계획을 지우면 `NULL` |
| `user_id`, `symbol` | 사용자, 종목 |
| `opened_at`, `closed_at`, `holding_days` | 보유 기간 |
| `quantity` | Decimal(38,18) |
| `net_pnl_krw`, `fees_krw` | 순손익(원), 수수료 |
| `net_return` | 순수익률 |
| `r_multiple` | 손절가가 있는 계획만. 없으면 `NULL` |
| `benchmark_return` | 그냥 들고 있었을 때 대비. 재료가 없으면 `NULL` |
| `adherence_label` | 준수 라벨 |
| `auto_tags`, `user_tags`, `user_tags_confirmed_at` | 자동 후보 태그와 사용자 확정 태그 |
| `sample_origin`, `computed_at` | 표본 출처, 계산 시각 |

- 인덱스: `(user_id, closed_at DESC)`, `(plan_id)`
- 자산군은 칼럼을 두지 않고 청산 거래의 `asset_type`으로 거른다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `DB-REQ-031` 첫 파일의 대응 줄 참고
