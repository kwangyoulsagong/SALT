---
id: FE-REQ-153
split_from: FE-REQ-036
feature: F004
area: fe
kind: UI
title: "투자 > 차트 > 조작 버튼 UI 정의"
priority: high
labels: [UI 정의, 투자, 차트]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

투자 상세 차트의 조작 버튼 UI를 정의한다.

확대, 축소, 처음 보기 세 버튼을 하나의 둥근 묶음으로 차트에 놓는다.

---

## Layout Explanation

### 버튼 묶음

| Property | Value |
|----------|-------|
| 테두리 | 1px `border.light` |
| Border Radius | `radius.base` |
| Background | White |
| 구분선 | 버튼 사이 1px |
| 역할 | toolbar |

---

### 버튼

| 버튼 | 아이콘 | 이름과 툴팁 |
|------|--------|-------------|
| 확대 | Plus | `확대` |
| 축소 | Minus | `축소` |
| 처음 보기 | RotateCcw | `처음 보기` |

| 상태 | 표시 |
|------|------|
| 크기 | 32 x 28 |
| hover | `neutral50` |
| 누름 | `neutral100` |
| focus | 2px `border.focus`, 안쪽으로 2px |

- 차트에 focus 가 있으면 방향키, `+`, `-`, `Home`, `End` 로 움직인다.
- 더블 클릭하면 처음 보기로 돌아간다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-036 에서 나눔
