---
id: FE-REQ-413
split_from: FE-REQ-064
feature: F017
area: frontend
kind: UI
title: "투자 > 종목 상세 > AI 시나리오 패널 > 머리 · 기간 탭 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

AI 시나리오 패널 머리와 기간 탭의 UI를 정의한다.

패널 맨 위에 이름, `✦ AI` 표시, 출처, 기준 시각이 한 줄로 있고 그 아래 기간 탭이 있다.

---

## Layout Explanation

### 머리

#### Layout

| Property | Value |
|---|---|
| Direction | Horizontal, 넘치면 줄바꿈 |
| Gap | 8px |

#### 요소

| 요소 | 값 |
|---|---|
| 이름 | `다음 시나리오` |
| AI 표시 | `✦ AI`, 12/16 Bold, `brand.primary`(휴대폰 13) |
| 출처 칩 | `과거 실제 결과` 또는 `모델 확률`. 값이 없는 기간은 숨김 |
| 기준 시각 | `M월 D일 HH:MM 기준` 형식, 오른쪽 끝, `text.tertiary` |

---

### 기간 탭

| Property | Value |
|---|---|
| 항목 | `1시간`, `4시간`, `1일`, `5일` |
| 기본 선택 | `1일` |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-8
