---
id: SRV-REQ-184
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "코치 > 리스크 예산 > 코인 · 국내 합산 변동성 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

코인과 국내 주식을 합친 보유 변동성 범위를 계산하는 동작을 정의한다.

`GET /api/coach/risk-budget` 의 `gauges.portfolioVolatility` 에 최근 실제 상관 값과 완전히 같이 움직인다고 본 값을 함께 준다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 낮은 값 | 최근 실제 상관으로 계산한 연 변동성 |
| 높은 값 | 상관을 1 로 본 값 |
| 국내 주식이 있을 때 | 거래일 기준 250일, 연 252일. 코인은 그날 09:00 에 닫힌 일봉 |
| 코인만 | 달력일 기준, 연 365일 |
| 상관 | 코인 쪽과 국내 쪽 수익률의 `crossCorrelation` |
| 이력 부족 종목 | 빼고 `coveredWeight` 로 알린다 |
| 국내 종가 비율이 0.69 ~ 1.31 밖인 날 | 그날 전체를 뺀다 |
| 거래정지일 | 직전 종가 |
| 수익률 60개 미만 | `insufficient_data` |

- 판정하거나 막지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-46 (SRV-REQ-040 에서 나눔)
- **2026-10-29**: 종목별 기여와 꼬리 손실 추가 (SRV-REQ-038)
- **2026-10-26**: 구현
