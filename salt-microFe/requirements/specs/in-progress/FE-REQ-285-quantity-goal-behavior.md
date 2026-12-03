---
id: FE-REQ-285
split_from: FE-REQ-010
feature: F000
area: fe
kind: FUNC
title: "저축 > 목표 > 수량 목표 기능 정의"
priority: high
labels: [기능 정의, 저축]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (C절 FR-20~29, D-2절 FR-40~46), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

수량 목표의 진행률 동작을 정의한다.

보유 기록의 수량으로 서버가 계산한 진행률을 화면이 그대로 보여 준다.

---

## Feature Description

### 진행률

| 항목 | 동작 |
|---|---|
| 계산 | 서버가 한다. 화면은 나누지 않는다 |
| 수량 | 보유 기록에서 온다 |
| 금액 적립 요청 | 서버가 422로 거절한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-92
