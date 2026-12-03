---
id: FE-REQ-207
split_from: FE-REQ-049
feature: F004
area: frontend
kind: UI
title: "투자 > 국내 주식 상세 > 호가·투자자 탭 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

국내 주식 `호가 · 투자자` 탭의 배치 UI를 정의한다.

탭이 넓으면 호가와 투자자별 순매수를 나란히, 좁으면 위아래로 둔다. 각 표의 모양은 FE-REQ-179, FE-REQ-180이 정한다.

---

## Layout Explanation

| 탭 안 폭 | 배치 |
|---|---|
| 1000px 이상 | 호가 최대 440px, 투자자 남는 폭 |
| 1000px 미만 | 위아래, 각자 전체 폭 |

| Property | Value |
|---|---|
| Gap | `lg` |
| 세로 정렬 | 위 맞춤 |
| 폭 기준 | 화면 폭이 아니라 탭 안 폭 |
| 거래정지 | 호가 없이 `투자자` 탭만 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-7, FR-8
