---
id: FE-REQ-174
split_from: FE-REQ-040
feature: F010
area: fe
kind: UI
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §9 · §10 슬라이스 3
title: "투자 > 종목 판단 > 투자유의 · 오래된 값 안내 문장 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-29
revised: 2026-12-03
---

## Summary

거래소 투자유의 종목과 값이 오래된 종목의 판단 안내 문장 UI를 정의한다.

판단은 막지 않고 그대로 보이며, 사정을 문장 한 줄로 덧붙인다.

---

## Layout Explanation

### 문장

| 경우 | 표시 |
|---|---|
| 투자유의 지정 | `거래소가 투자유의로 지정한 종목이에요 — 규칙은 지정 사유를 알지 못해요` |
| 시세나 지표가 오래됨 | `{시각} {시세 · 지표} 값 기준이에요 — 새 값이 들어오면 바로 다시 판단해요` |
| 시각을 모름 | `{시각}` 자리에 `마지막` |

| Property | Value |
|---|---|
| 시각 형식 | KST `11월 7일 09:00` |
| 항목 여럿 | ` · ` 로 잇는다 |
| 색 | 빨간색 · 경고 아이콘 · 다시 시도 버튼 없음 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-040 에서 나눔
