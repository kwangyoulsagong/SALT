---
id: FE-REQ-199
split_from: FE-REQ-048
feature: F006
area: frontend
kind: UI
title: 홈 > 다가오는 일 > 증시 일정 UI 정의
priority: high
labels: [UI 정의, 홈]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

다가오는 일 카드 아래 증시 일정의 UI를 정의한다.

`증시 일정` 머리 아래에 달력 칩, 일정 이름, 남은 날을 보인다. 일정이 없으면 그리지 않는다.

---

## Layout Explanation

### 행

| Property | Value |
|---|---|
| Min Height | 52px |
| 달력 칩 | 44px, 곡률 12, `neutral.100`, 월 12 · 일 14 bold |
| 이름 | 13 / 20 600, 아래 `{n}월 {n}일` |
| 남은 날 | `D-{n}`, 당일 `오늘` |
| 3일 이내 | `brand.lighter` 배경 |
| 그 밖 | `neutral.100` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
