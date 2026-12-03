---
id: FE-REQ-121
split_from: FE-REQ-006
title: "공통 > @repo/ui > 막대 비교와 단계 표시 UI 정의"
priority: high
labels: [UI 정의, 공통, design-system, component, a11y, ui, layout]
created: 2026-09-09
revised: 2026-12-03
updated: 2026-09-09
---

## Summary

항목 값을 막대로 비교하는 `BarChart` 와 절차의 현재 위치를 보여 주는 `ProgressStepper` 의 UI를 정의한다.

---

## Layout Explanation

### BarChart

| Property | Value |
|---|---|
| 높이 | 140px(기본) |
| 막대 | 최대 너비 48px, 최소 높이 2px, 위쪽만 둥글게 |
| tone | `brand`, `up`, `down`, `neutral`, `ai`(항목마다 지정) |
| 이름, 값 | `t8` |
| 접근성 | 그림은 숨기고 같은 값을 담은 `<table>` 을 함께 낸다 |

---

### ProgressStepper

| Property | Value |
|---|---|
| 표시 | 24px 원과 2px 연결선, 아래에 이름(`t8`) |
| 접근성 | 목록 이름 `진행 단계`, 현재 단계에 `aria-current="step"` |
| 움직임 줄이기 설정 | 전환 없음 |

| 상태 | 원 | 이름 |
|---|---|---|
| 지남 | `brand.primary` 에 체크 | `neutral.700` |
| 현재 | `brand.lighter` 에 `brand.primary` 테두리 | `text.primary` Bold |
| 남음 | `neutral.100` | `neutral.700` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-006 에서 나눔. 대응은 그 파일의 Changelog
