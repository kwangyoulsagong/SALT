---
id: FE-REQ-405
split_from: FE-REQ-058
feature: F014
area: frontend
kind: UI
title: "공통 > 때맞춘 팁 카드 UI 정의"
priority: medium
labels: [UI 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

저축과 가계부 화면에 뜨는 때맞춘 팁 카드의 UI를 정의한다.

요약 아래에 지금 해당될 수 있는 제도 하나를 카드로 보여 준다.

---

## Layout Explanation

### 위치

| 화면 | 위치 |
|---|---|
| 저축 `/goals` | 요약 아래 |
| 가계부 `/household` | 요약 아래 |

---

### 카드

| Property | Value |
|---|---|
| Padding | 12px 16px |
| 모서리 | medium |
| 바탕 | `neutral[50]` |
| 테두리 | 1px `neutral[200]` |
| Gap | 4px |

---

### 요소

| 요소 | 값 |
|---|---|
| 머리말 | `이번에 해당될 수 있는 제도`, `neutral[700]` |
| 제목 | Bold |
| 요약 | 한 덩어리 문장 |
| 링크 | `자세히`, `공식 안내 보기` (Bold, 밑줄) |
| 출처 | 출처 이름 |
| 닫기 | `×` 44×44px (접근성 이름 `이 팁 닫기`) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 의 카드 모양
