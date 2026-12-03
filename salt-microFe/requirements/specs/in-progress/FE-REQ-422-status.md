---
id: FE-REQ-422
split_from: FE-REQ-064
feature: F017
area: frontend
kind: UI
title: "투자 > 종목 상세 > 지연 안내 문구 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

새 값을 아직 못 받았을 때의 안내 문구 UI를 정의한다.

판단, 국내 호가, 국내 소식 영역에 보인다.

---

## Layout Explanation

### 안내

| 대상 | 표시 |
|---|---|
| 판단을 새로 못 받음 | 마지막 판단 + `HH:MM에 받은 판단이에요 · 새 판단을 받는 중` |
| 국내 호가 준비 중 | `호가를 받고 있어요.` |
| 국내 소식이 최근 것뿐 | 제목 `최근 소식` + `오늘 걸린 소식이 아직 없어 최근 7일 소식을 보여 줘요.` |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-0
