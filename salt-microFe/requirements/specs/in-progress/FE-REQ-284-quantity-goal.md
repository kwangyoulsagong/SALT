---
id: FE-REQ-284
split_from: FE-REQ-010
feature: F000
area: fe
kind: UI
title: "저축 > 목표 > 수량 목표 UI 정의"
priority: high
labels: [UI 정의, 저축]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (C절 FR-20~29, D-2절 FR-40~46), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

수량으로 모으는 목표의 UI를 정의한다.

목표 추가에서 `금액`과 `수량` 중 고르고, 목표 카드는 값 자리의 단위만 바뀐다.

---

## Layout Explanation

### 목표 추가

| 항목 | 값 |
|---|---|
| 첫 줄 | `금액` / `수량` 선택, 기본 `금액` |
| `수량`일 때 | 금액 대신 종목 선택(검색 모달)과 목표 수량 |
| 목표 수량 | 소수 입력, 코인은 8자리까지 |
| 그대로 | 분류, 목표일 |

---

### 목표 카드

| 항목 | 값 |
|---|---|
| 모양 | 금액 목표와 같다 |
| 값 | `0.42 / 1 BTC` |
| 적립 | 금액 적립 동작을 숨긴다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-90 · FR-91 · FR-93
