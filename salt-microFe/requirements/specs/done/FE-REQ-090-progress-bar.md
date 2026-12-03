---
id: FE-REQ-090
split_from: FE-REQ-005
title: 디자인 시스템 > ProgressBar UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`ProgressBar` 의 UI를 정의한다.

회색 길 위에 비율만큼 색을 채운다. 여러 구간을 이어 보일 수도 있다.

---

## Layout Explanation

### 막대

| Property | Value |
|---|---|
| Height | 8px (바꿀 수 있다) |
| Radius | full |
| 바탕 | `neutral.100` |
| 값 범위 | 0~1 |
| 톤 | brand(기본) · up · down · success · warning · neutral · ai |
| 움직임 | 처음 차오름. 줄인 모션에서는 없다 |

---

### 읽어 주기

| 형태 | 표시 |
|---|---|
| 하나 | 진행 막대로 읽고 0~100 값을 알린다 |
| 여러 구간 | 그림으로 읽고 `{이름}: {구간} {n}%` 를 알린다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
