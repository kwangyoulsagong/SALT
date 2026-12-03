---
id: FE-REQ-082
split_from: FE-REQ-005
title: 디자인 시스템 > 토큰 > 곡률 · 간격 · 그림자 UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`@repo/ui` 곡률, 간격, 그림자 토큰의 UI를 정의한다.

그림자는 실제로 떠 있는 것에만 쓰고, 묶음은 흰 면과 회색 띠로 나눈다.

---

## Layout Explanation

### 곡률

| 토큰 | 값 |
|---|---|
| `none` `xs` `small` `base` | 0 · 2 · 4 · 8 |
| `medium` `large` `xl` `full` | 12 · 16 · 20 · 9999 |
| `button.sm` / `md` / `lg` / `xl` | 8 / 10 / 14 / 16 |

---

### 간격

| 토큰 | 값 |
|---|---|
| `xs` `sm` `md` `lg` | 4 · 8 · 12 · 16 |
| `lg2` | 20 (목록 행 좌우 여백) |
| `xl` `2xl` `3xl` | 24 · 32 · 48 |
| `4xl` `5xl` `6xl` | 64 · 80 · 96 |

---

### 그림자

| 토큰 | 값 |
|---|---|
| `elevation.none` | 없음 |
| `elevation.sm` | `0 1px 2px rgba(25,31,40,.04), 0 2px 8px rgba(25,31,40,.04)` |
| `elevation.md` | `0 4px 16px rgba(25,31,40,.08)` |
| `elevation.lg` | `0 18px 50px rgba(25,31,40,.18)` |
| `elevation.sheet` | `0 -8px 30px rgba(25,31,40,.16)` |
| `colors.shadow.*` | 폐기 예정. 색만 필요할 때 쓴다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
