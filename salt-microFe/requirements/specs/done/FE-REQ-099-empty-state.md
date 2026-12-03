---
id: FE-REQ-099
split_from: FE-REQ-005
title: 디자인 시스템 > EmptyState UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`EmptyState` 의 UI를 정의한다.

아이콘, 제목, 설명, 버튼을 가운데로 쌓아 빈 상태와 결과를 보인다.

---

## Layout Explanation

### 배치

| Property | Value |
|---|---|
| Padding | 48px 20px |
| Gap | 12px |
| 아이콘 판 | 원 48px (끌 수 있다) |
| 제목 | `t5` bold |
| 설명 | `t7`, `text.tertiary`, 최대 320px |

---

### 톤

| 톤 | 아이콘 판 |
|---|---|
| empty (기본) | `neutral.100` / `neutral.500` |
| success | `successLight` / `successDark` |
| error | `errorLight` / `errorDark` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
