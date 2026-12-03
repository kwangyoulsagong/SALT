---
id: FE-REQ-107
split_from: FE-REQ-005
title: 디자인 시스템 > Toast UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`Toast` 의 UI를 정의한다.

화면 아래 가운데에 짧은 알림을 쌓는다.

---

## Layout Explanation

### 상자

| Property | Value |
|---|---|
| 위치 | 아래 24px + 안전 영역, 가운데 |
| Width | 최대 420px, 좌우 16px 남김 |
| Padding | 12px 16px |
| Radius | 12px |
| 글자 | `t6` |
| 쌓기 간격 | 8px |

---

### 톤

| 톤 | 배경 / 글자 |
|---|---|
| neutral (기본) | `neutral.800` / 흰색 |
| success · error · warning · info | 각 상태의 옅은 배경 / 진한 글자 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
