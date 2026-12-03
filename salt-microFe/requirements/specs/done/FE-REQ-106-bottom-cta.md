---
id: FE-REQ-106
split_from: FE-REQ-005
title: 디자인 시스템 > BottomCTA UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`BottomCTA` 의 UI를 정의한다.

화면 아래 버튼 하나나 둘을 놓는 띠다.

---

## Layout Explanation

### 띠

| Property | Value |
|---|---|
| Padding | 12px 20px, 아래는 안전 영역을 더한다 |
| 배치 | single 하나 · double 둘을 같은 폭 |
| 왼쪽 자리 | 버튼 앞에 보조 요소를 둘 수 있다 |
| 고정 | 선택. 화면 아래 고정 + `elevation.sheet` |
| 고정 아님 | 위 1px `border.light` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
