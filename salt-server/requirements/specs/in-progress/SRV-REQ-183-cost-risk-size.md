---
id: SRV-REQ-183
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "코치 > 국내 주식 > 거래 비용 · 리스크 예산 · 사이즈 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

국내 주식의 거래 비용을 계산하고 리스크 예산과 매수 크기에 반영하는 동작을 정의한다.

매도일의 거래세와 수수료를 쓰고, 손실 제한 가격에 못 팔 경우의 손실도 함께 보여 준다.

---

## Feature Description

### 비용

| 항목 | 값 |
|---|---|
| 거래세 | 매도일 기준 2021 ~ 22년 0.23%, 2023년 0.20%, 2024년 0.18%, 2025년 0.15%, 2026년부터 0.20% |
| 수수료 | 한쪽 `KR_STOCK_COMMISSION_RATE_PER_SIDE`, 기본 0.000186 |
| 빠진 것 | 호가 차이와 체결 미끄러짐 |
| 사이즈 | 거래세는 파는 금액에만. `assumptions.sellTaxRate`(코인 `null`) |

---

### 리스크 예산

| 항목 | 동작 |
|---|---|
| 대상 | 코인과 국내 주식의 보유, 1년 거래. 비율의 분모는 둘의 합 |
| 계획 | 국내 주식 거래에 연결된다 |

---

### 갭 손실 `gapScenarios`

국내 주식 매수에 손실 제한 가격이 있을 때만 나온다.

| 값 | 뜻 |
|---|---|
| `limitDown` | 손실 제한 가격 바로 위에서 다음 날 하한가(−30%)로 시작한 경우 |
| `historicalGap` | 최근 5년 밤사이 갭의 하위 1%. `worstGapRate`, `sample`, `since` |
| `noteCode` | `stop_may_not_fill` |

- 갭은 손실 제한 가격 기준이다.
- 시가를 전일 종가로 나눈 값이 0.69 ~ 1.31 밖이면 뺀다.
- 표본이 250개 미만이면 하한가 줄만 준다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-38, FR-44(비용), FR-45 (SRV-REQ-040 에서 나눔)
- **2026-10-26**: 거래세 표, 갭 손실, 리스크 예산 국내 합산
