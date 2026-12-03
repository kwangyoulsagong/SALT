---
id: FE-REQ-092
split_from: FE-REQ-005
title: 디자인 시스템 > KeyValueList UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`KeyValueList` 의 UI를 정의한다.

라벨과 값을 한 줄씩 한 열이나 두 열로 보인다.

---

## Layout Explanation

### 행

| Property | Value |
|---|---|
| Min Height | 40px |
| Padding | 8px 0 |
| 라벨 | `t7`, `text.tertiary` |
| 값 | `t7` semibold, 오른쪽 정렬, 같은 폭 숫자 |
| 값 톤 | default · up · down · muted |
| 구분선 | 1px `neutral.100`, 마지막 줄은 없음 |
| 열 | 1 또는 2. 2열은 화면 360px 이상, 열 간격 16px |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
