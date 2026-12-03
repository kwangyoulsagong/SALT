---
id: FE-REQ-111
split_from: FE-REQ-005
title: 디자인 시스템 > IconButton UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`IconButton` 의 UI를 정의한다.

아이콘만 있는 버튼이다. 읽어 줄 이름이 꼭 있다.

---

## Layout Explanation

### 크기와 모양

| 항목 | 값 |
|---|---|
| sm / md / lg | 32 / 40 / 48px |
| 곡률 | 10px, `round` 면 원 |
| 비활성 | Opacity 40% |

---

### 변형

| 변형 | 배경 / 아이콘 | 호버 |
|---|---|---|
| ghost (기본) | 없음 / `text.primary` | `neutral.50` |
| tonal | `neutral.100` / `neutral.700` | `neutral.200` |
| solid | `brand.primary` / 흰색 | `brand.hover` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
