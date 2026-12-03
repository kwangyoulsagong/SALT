---
id: FE-REQ-097
split_from: FE-REQ-005
title: 디자인 시스템 > BottomSheet UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`BottomSheet` 의 UI를 정의한다.

어두운 배경 위에 아래에서 올라오는 시트다.

---

## Layout Explanation

### 시트

| Property | Value |
|---|---|
| 배경 가림 | `overlay.dark` |
| Max Width | 480px |
| Max Height | 85dvh |
| 위 곡률 | 20px |
| 그림자 | `elevation.sheet` |
| 손잡이 | 40 × 4px, `neutral.300` |
| 제목 | `t4` bold, 12px 20px 8px |
| 본문 | 8px 20px 24px, 넘치면 안에서 스크롤 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
