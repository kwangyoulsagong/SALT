---
id: FE-REQ-088
split_from: FE-REQ-005
title: 디자인 시스템 > Badge UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`Badge` 의 UI를 정의한다.

옅은 배경에 진한 글자를 올린 작은 꼬리표다.

---

## Layout Explanation

### 크기

| 크기 | Height | Padding | 글자 |
|---|---|---|---|
| sm | 20px | 0 4px | `t8` semibold |
| md (기본) | 24px | 0 8px | `t7` semibold |

- 곡률 4px, 아이콘과 글자 간격 4px.

---

### 톤

| 톤 | 배경 | 글자 |
|---|---|---|
| neutral | `neutral.100` | `neutral.700` |
| brand | `brand.lighter` | `brand.active` |
| up | `special.upLight` | `special.upDark` |
| down | `special.downLight` | `special.downDark` |
| success | `status.successLight` | `status.successDark` |
| warning | `status.warningLight` | `status.warningDark` |
| ai | `ai.lighter` | `neutral.800` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
