---
id: DB-REQ-053
split_from: DB-REQ-013
feature: F003
area: db
kind: SCHEMA
title: "플랜 > 밸류에이션 밴드 > 주간 실행 표 스키마 정의"
priority: high
labels: [스키마 정의, 플랜]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/to-do/FEATURE-003-monthly-accumulation-amount-feature.md
---

## Summary

주마다의 적립 계획과 실행 기록을 담는 `weekly_plan_executions` 표를 정의한다.

사용자, 주, 자산마다 한 행에 그 주 배수의 근거를 함께 저장한다. 실행 금액은 사용자가 직접 체크한 값만 담는다.

---

## Data Definition

### weekly_plan_executions

유일 키는 `(user_id, week_of, asset)`, 인덱스는 `(user_id, week_of DESC)`다.

| 열 | 내용 |
|---|---|
| `week_of` | 한국 시간 월요일(CHECK) |
| `asset` | `btc` 또는 `kospi` |
| `weekly_base_krw` | 그 주 기본액 |
| `multiplier` | 0~3 |
| `planned_krw` | 계획액 |
| `band_key`, `gate_passed`, `blocked_reason`, `prereg_key`, `indicator_value` | 그 주 배수의 근거 |
| `fallback` | 대체값을 썼는지. 기본 `false` |
| `status` | `planned`(기본), `executed`, `skipped` |
| `executed_krw`, `recorded_at` | `executed`일 때만 값이 있다 |

- 금액은 0 이상이다.
- 이번 달 적립 합계는 `week_of`가 그 달에 속한 `executed` 행의 `executed_krw` 합이다. 따로 저장하지 않는다.
- 데이터 등급 주석은 `financial: 주마다 적립 계획 금액 · 배수 · 직접 체크한 실행 금액`이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `DB-REQ-013` 첫 파일의 대응 줄 참고
