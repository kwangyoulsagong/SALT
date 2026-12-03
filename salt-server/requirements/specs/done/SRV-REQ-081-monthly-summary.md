---
id: SRV-REQ-081
split_from: SRV-REQ-020
feature: F003
area: srv
kind: FUNC
title: "적립 > 이번 달 적립 합계 기능 정의"
priority: high
labels: [기능 정의, 적립]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

이번 달 적립 합계와 진행률의 계산을 정의한다.

KST 기준 그 달에 시작한 주의 실행 금액을 더하고, 남은 날과 실행한 주 수를 함께 준다.

---

## Feature Description

### 값

| 필드 | 계산 |
|---|---|
| `executedKrw` | `weekOf` 가 그 달인 `executed` 행의 `executedKrw` 합 |
| `plannedKrw` | 같은 행의 `plannedKrw` 합 |
| `monthlyBaseKrw` | 설정값 |
| `progressPct` | `executedKrw ÷ plannedKrw`. 계획이 0이면 null |
| `daysLeft` | KST 말일까지 남은 날 |
| `executedWeeks`, `totalWeeks` | 실행한 주와 전체 주 |

- 달성이나 미달성 같은 평가 문구는 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-80~83 이 파일
