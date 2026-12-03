---
id: FE-REQ-211
split_from: FE-REQ-050
feature: F011
area: frontend
kind: UI
title: "투자 > 시장 요약 띠 > 작은 항목 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
status: done (2026-11-02)
---

## Summary

시장 요약 띠 작은 항목의 UI를 정의한다.

항목마다 왼쪽에 작은 차트, 오른쪽에 이름과 가격, 등락을 두 줄로 보여 준다. 국내 탭에는 종목과 지수가 함께 놓인다.

---

## Layout Explanation

### 항목

| Property | Value |
|---|---|
| Height | 56px |
| Padding | 8px 12px, 오른쪽 `sm` |
| 차트 | 56 × 40px |
| 차트와 글 Gap | `md` |
| 로고 | 원형 16px. 지수는 로고 없음 |
| 이름 | `fontSizes.sm` / 16 medium |
| 가격과 등락 | 대표 항목과 같은 규칙 (FE-REQ-210) |

### 종목과 지수

| 대상 | 링크 | Hover 바탕 | 셰브론 |
|---|---|---|---|
| 종목 | 있음 | `neutral[100]` | 없음 |
| 지수 | 없음 | 없음 | 없음 |

### `변동 큼` 항목

| 방향 | 바탕 |
|---|---|
| 오름 | `special.upLight` |
| 내림 | `special.downLight` |
| 보합 | 없음 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2, FR-3 의 작은 항목
