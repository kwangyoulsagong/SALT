---
id: FE-REQ-214
split_from: FE-REQ-050
feature: F011
area: frontend
kind: UI
title: "투자 > 시세 화면 > 위험·판정 성적 띠 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
status: done (2026-11-02)
---

## Summary

투자 시세 화면에서 시장 요약 띠 위에 놓이는 위험, 판정 성적 띠의 UI를 정의한다.

흰 패널 하나에 `위험에 노출된 돈`과 `판정 성적표` 두 항목을 나란히 놓는다. 코인 탭과 국내 탭이 같은 모양이다.

---

## Layout Explanation

### 띠

| Property | Value |
|---|---|
| 열 | 2열 같은 폭. 1024px 이하는 1열 |
| 위 Margin | `xl` |
| Border Radius | 16px |
| Background | `background.white` |
| 테두리 | 안쪽 1px `desk.line` |

### 항목

| Property | Value |
|---|---|
| Min Height | 76px |
| Padding | 14px 20px |
| 구성 | 글(라벨, 값, 설명, Gap 2px) → 셰브론 |
| 항목 사이 | 1px `neutral[100]` |
| Hover | 옅은 바탕 `rgba(7, 25, 76, 0.04)` |
| Focus | 2px `neutral[900]` |

| 요소 | Typography | Color |
|---|---|---|
| 라벨 | 12 / 18 semibold | `neutral[700]` |
| 값 | 15 / 22 bold, 고정폭 숫자, 자르지 않음 | `neutral[900]` |
| 손실 예산을 넘은 값 | 같음 | `status.warningDark` |
| 설명 | 12 / 18, 자르지 않음 | `neutral[700]` |

### 항목 이름

| 항목 | 라벨 | 링크 이름 |
|---|---|---|
| 위험 | `위험에 노출된 돈` | `코치 리포트에서 리스크 예산 · 내 기준 보기` |
| 성적 | `판정 성적표` | `코치 리포트에서 판정 성적표 · 빗나간 판정 보기` |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5 의 모양
- **2026-11-17**: 목표 비중 항목을 지워 두 항목이 됨 (`FE-REQ-064` FR-12)
