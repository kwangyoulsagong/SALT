---
id: FE-REQ-091
split_from: FE-REQ-005
title: 디자인 시스템 > Banner UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`Banner` 의 UI를 정의한다.

왼쪽 색 선과 옅은 배경의 안내 상자다. 경고와 면책에 쓴다.

---

## Layout Explanation

### 상자

| Property | Value |
|---|---|
| Padding | 12px 16px |
| Radius | 12px |
| 왼쪽 선 | 3px |
| 제목 | `t6` bold |
| 설명 | `t7`, `neutral.700` |

---

### 톤

| 톤 | 배경 | 왼쪽 선 | 알림 방식 |
|---|---|---|---|
| info (기본) | `infoLight` | `infoDark` | 안내 |
| warning | `warningLight` | `warningDark` | 경고 |
| error | `errorLight` | `errorDark` | 경고 |
| success | `successLight` | `successDark` | 안내 |
| neutral | `neutral.50` | `neutral.300` | 안내 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
