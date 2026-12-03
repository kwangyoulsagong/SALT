---
id: FE-REQ-089
split_from: FE-REQ-005
title: 디자인 시스템 > Chip UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`Chip` 의 UI를 정의한다.

고름 상태를 가진 알약 버튼이다.

---

## Layout Explanation

### 크기

| 크기 | Height | Padding | 글자 |
|---|---|---|---|
| sm | 28px | 0 12px | `t7` |
| md (기본) | 36px | 0 16px | `t6` |

---

### 상태

| 상태 | 표시 |
|---|---|
| 기본 | 흰 배경, 1px `border.light`, `neutral.700` medium |
| 호버 | `neutral.50` |
| 고름 | 테두리 `brand.primary`, 배경 `brand.lighter`, 글자 `brand.active` semibold, `aria-pressed` |
| 비활성 | Opacity 40% |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
