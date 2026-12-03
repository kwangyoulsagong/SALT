---
id: FE-REQ-318
split_from: FE-REQ-026
feature: F004
area: fe
kind: UI
title: "투자 > AI 코치 > 주의할 점 UI 정의"
priority: critical
labels: [UI 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 리포트의 주의할 점 목록 UI를 정의한다.

심각한 순으로 한 줄씩 놓고 종목 칩으로 거른다.

---

## Layout Explanation

### 목록

| Property | Value |
|----------|-------|
| 순서 | 심각도 높은 순, 심각도 값은 보여 주지 않는다 |
| 점 | 6px warning |
| Typography | 14/22 |
| 줄 | Padding 12, 선 `neutral100` |
| 비어 있음 | `지금 주의할 점은 없어요.` |

---

### 종목 칩

| 항목 | 표시 |
|------|------|
| 칩 | `전체` 와 종목, 작은 칩 |
| 이름 | `주의할 점 종목별로 보기` |
| 나오는 때 | 종목이 2개 이상이거나, 1개이면서 종목 없는 항목이 있을 때 |
| 고른 종목이 사라짐 | `전체` 로 돌린다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-026 에서 나눔
