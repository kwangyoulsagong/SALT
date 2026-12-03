---
id: FE-REQ-103
split_from: FE-REQ-005
title: 디자인 시스템 > Sparkline UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`Sparkline` 의 UI를 정의한다.

작은 흐름선 하나를 그린다.

---

## Layout Explanation

### 선

| Property | Value |
|---|---|
| 기본 크기 | 64 × 24px |
| 두께 | 1.5px |
| 면 채움 | 선택. 위 22%에서 아래 0% |
| 기준선 | 선택. `neutral.300` 1px 점선 |
| 점이 2개 미만 | 그리지 않는다 |

---

### 색

| 톤 | 규칙 |
|---|---|
| auto (기본) | 끝이 처음보다 크면 `special.up`, 작으면 `special.down`, 같으면 `neutral.400` |
| brand | `brand.primary` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
