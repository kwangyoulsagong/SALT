---
id: DB-REQ-087
split_from: DB-REQ-003
feature: F000
area: db
kind: MIGRATION
source: FEATURE-000 FR-1/FR-34/FR-44, DB-REQ-001, DB-REQ-002 FR-60~62, pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
title: "저축 > 목표 수량 칼럼 마이그레이션 스키마 정의"
priority: high
labels: [스키마 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

목표를 수량으로 세우기 위한 칼럼 추가 절차를 정의한다.

목표에 수량과 종목 칼럼을 더하며 기존 금액 목표 데이터는 그대로다.

---

## Data Definition

### 칼럼 추가

| 항목 | 규칙 |
|---|---|
| 바꾸는 것 | 수량 칼럼과 종목 칼럼 추가, 제약 완화 |
| 기존 데이터 | 바꾸지 않는다 |
| 제약 | CHECK 를 SQL 에 직접 넣고, 다음 마이그레이션에서 지워지지 않는지 확인한다 |
| 전후 확인 | 목표 건수와 목표 금액이 있는 건수가 같다 |
| 되돌리기 | SQL 을 함께 올린다. 수량 목표가 있으면 실패한다 |

- 마이그레이션 이름: `20260921_goal_quantity_target`
- 목표 표는 지금 Kotlin 저축 서비스가 주인이다(`DB-REQ-036`).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-003 의 Changelog 에 대응표가 있다
