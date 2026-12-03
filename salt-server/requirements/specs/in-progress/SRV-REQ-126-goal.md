---
id: SRV-REQ-126
split_from: SRV-REQ-008
feature: F000
area: srv
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md, pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
title: "저축 > 목표 수량 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

금액 대신 수량으로 목표를 세우는 동작을 정의한다.

목표는 금액 또는 수량 하나를 가지고, 수량 목표의 진행률은 보유 수량으로 계산한다. 목표는 지금 Kotlin 저축 서비스가 맡는다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 입력 | `targetAmount` 또는 `targetQuantity` + `symbol` 중 정확히 하나. 둘 다거나 둘 다 없으면 422 |
| 정밀도 | 수량은 `Decimal` 로 받고 계산한다 |
| 진행률 | 보유 수량 ÷ `targetQuantity`. `currentQuantity`, `progressRate` 를 응답에 싣고 저장하지 않는다 |
| 종류 | `goalType`: `amount`, `quantity`. 금액 목표의 동작은 그대로 |
| 적립 | 수량 목표에 금액 적립을 하면 422 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-008 의 Changelog 에 대응표가 있다
