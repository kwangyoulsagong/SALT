---
id: FE-REQ-419
split_from: FE-REQ-064
feature: F017
area: frontend
kind: UI
title: "투자 > 종목 상세 > AI 시나리오 패널 > 내 기준 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

패널 아래 `내 기준` 줄의 UI를 정의한다.

보유한 종목에서 내가 정한 선까지의 거리와 평단 대비 손익을 `나만 보여요`와 함께 보여 준다.

---

## Layout Explanation

### 내 기준

| 요소 | 값 |
|---|---|
| 이름 | `내 기준` |
| 선까지 거리 | `내가 정한 손절선({가격}원)까지 −n.n%` 또는 `내가 정한 목표선({가격}원)까지 +n.n%` |
| 평단 | `· 내 평단 {가격}원 대비 +n.n%`. 수익 색은 오름, 내림을 따른다 |
| 표시 | `나만 보여요` |

| 상태 | 표시 |
|---|---|
| 보유 없음 | 줄을 그리지 않음 |
| 정한 선 없음 | `정한 선이 없어요 — 거래를 적을 때 손절선을 함께 적을 수 있어요` |
| 실패 | `내 보유를 지금 불러오지 못했어요` |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-11
- **2026-11-13**: 평단을 기본으로 보이고 선까지 거리를 앞에 둠
