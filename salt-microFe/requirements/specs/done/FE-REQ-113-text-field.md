---
id: FE-REQ-113
split_from: FE-REQ-005
title: 디자인 시스템 > TextField UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`TextField` 의 UI를 정의한다.

라벨, 입력, 도움말이나 오류 문구를 세로로 놓는다.

---

## Layout Explanation

### 변형

| 변형 | 높이 | 모양 |
|---|---|---|
| box (기본) | 52px | 1px 테두리, 곡률 10 |
| filled | 56px | `neutral.100`, 곡률 14, `t5` |
| line | 48px | 아래 1.5px 선 |
| big | 60px | 아래 2px 선, `t3` bold |
| hero | 72px | 선 없음, `t1` bold |
| compact | 32px | 곡률 8, 13px |

---

### 상태

| 상태 | 표시 |
|---|---|
| 초점 | 테두리 `border.focus` (compact 는 `neutral.800` 2px) |
| 오류 | 테두리와 문구 `errorDark`, 문구 `t7` |
| 도움말 | `t7`, `text.tertiary` |
| 비활성 | `neutral.50`, Opacity 70% |
| 앞뒤 요소 | 입력 양옆 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
