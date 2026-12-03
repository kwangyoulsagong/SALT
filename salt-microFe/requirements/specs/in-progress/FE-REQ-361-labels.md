---
id: FE-REQ-361
split_from: FE-REQ-045
feature: F009
area: fe
kind: UI
title: "코치 > 틀린 성적 라벨 UI 정의"
priority: high
labels: [UI 정의, 코치]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md FR-33 · bff/requirements/specs/done/BFF-REQ-042-performance-claim-period-sample-api.md
---

## Summary

성적의 빗나간 수와 사례에 붙는 라벨의 UI를 정의한다.

전체 표본의 빗나간 수와 최근 사례를 서로 다른 말로 구분해 보여 준다.

---

## Layout Explanation

### 라벨

| 대상 | 문구 |
|---|---|
| 빗나간 수 (전체 표본) | `틀렸던 때 {n}건` |
| 성적 정보가 없을 때 | `최근 틀렸던 때 {n}건` |
| 사례 목록 제목 | `최근 틀렸던 때` |
| 추천의 표본 수 | `표본 {n}회` |
| 게이지의 기준 비교 | `오른 비율 {값} (모든 날 {값})` |

- 예: `오른 비율 56% (모든 날 52%)`
- 사례 목록에는 틀린 사례만 보인다.
- 같은 날, 같은 종목, 같은 판단이 두 건이어도 두 행이 모두 보인다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4~6
