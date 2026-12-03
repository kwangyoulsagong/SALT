---
id: FE-REQ-101
split_from: FE-REQ-005
title: 디자인 시스템 > Toggle UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`Toggle` 의 UI를 정의한다.

켬과 끔을 바꾸는 스위치다. 라벨을 왼쪽에 둘 수 있다.

---

## Layout Explanation

### 스위치

| Property | Value |
|---|---|
| 길 | 52 × 32px |
| 손잡이 | 28px 흰 원 |
| 켬 | `brand.primary`, 손잡이 20px 이동 |
| 끔 | `neutral.300` |
| 비활성 | Opacity 40% |
| 라벨 | `t6`, 간격 12px |
| 읽기 | 스위치, 키보드로 바꾼다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
