---
id: FE-REQ-115
split_from: FE-REQ-005
title: 디자인 시스템 > SegmentedControl UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`SegmentedControl` 의 UI를 정의한다.

회색 막대 안에서 고른 항목이 흰 조각으로 보인다.

---

## Layout Explanation

### 막대

| Property | Value |
|---|---|
| 바탕 | `background.gray`, 안쪽 2px, 곡률 8 |
| 항목 | 5px 9px, 14px medium |
| 고른 항목 | 흰 조각, `text.primary` |
| 다른 항목 | `text.lightGray` |
| 움직임 | 흰 조각이 고른 항목으로 미끄러진다 |
| 넘침 | 막대 안에서 가로 스크롤 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
