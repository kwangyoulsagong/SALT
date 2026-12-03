---
id: FE-REQ-100
split_from: FE-REQ-005
title: 디자인 시스템 > Skeleton UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`Skeleton` 의 UI를 정의한다.

불러오는 자리에 회색 덩어리를 보이고 빛이 지나간다.

---

## Layout Explanation

### 덩어리

| Property | Value |
|---|---|
| 기본 크기 | 폭 100%, 높이 16px |
| Radius | none · small(기본) · base · medium · full |
| 색 | `neutral.100` |
| 여러 줄 | 간격 8px, 마지막 줄 폭 60% |
| 반짝임 | 1.5초 반복. 줄인 모션에서는 없다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
