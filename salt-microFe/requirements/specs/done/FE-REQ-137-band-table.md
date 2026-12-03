---
id: FE-REQ-137
split_from: FE-REQ-022
feature: F003
area: fe
kind: UI
title: "투자 > 적립 > 밴드 표 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

자산 카드 안 밴드 표의 UI를 정의한다.

밴드마다 이름, 구간, 배수를 표로 보여 주고 지금 밴드 줄은 바탕색과 `지금` 글자로 강조한다. 값은 바꿀 수 없다.

---

## Layout Explanation

### 표

| Property | Value |
|---|---|
| Width | 100% |
| Typography | 13px, 고정폭 숫자 |
| 캡션 | `{자산} 밴드 표 — 사전등록 값, 바꿀 수 없어요`, 12px `text.secondary`, 왼쪽 |
| 머리 | `밴드`, `구간`, `배수`, 12px medium `text.secondary`, Padding 6px 8px |
| 칸 Padding | 8px |
| 줄 구분 | 1px solid `border.light` |
| 배수 열 | 오른쪽 정렬, `{n}배` |

### 밴드 이름

`아주 낮음`, `낮음`, `보통`, `높음`, `아주 높음`

### 구간 표기

| 위치 | 비트코인(MVRV Z) | 코스피(PER 백분위) |
|---|---|---|
| 첫 줄 | `Z {n} 미만` | `하위 {n}% 미만` |
| 가운데 | `Z {a} 이상 Z {b} 미만` | `하위 {a}% 이상 하위 {b}% 미만` |
| 끝 줄 | `Z {n} 이상` | `하위 {n}% 이상` |

### 지금 밴드 줄

| Property | Value |
|---|---|
| Background | `rgba(7, 25, 76, 0.04)` |
| 글자 | bold |
| 이름 뒤 | ` · 지금` |

- 밴드 줄이 없으면 표를 그리지 않는다.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-22~24, 72
