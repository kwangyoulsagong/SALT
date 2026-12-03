---
id: SRV-REQ-145
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > 종목 판단 > 가격 구간 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

보유 종목은 내 규칙 가격을, 미보유 종목은 과거 가격의 관찰 구간을 주는 규칙을 정의한다.

두 가지 모두 예측이 아니라고 표시하며 수익률은 주지 않는다.

---

## Feature Description

### 종류

| `zone.kind` | 내용 |
|---|---|
| `held_rule` | 익절 계획 세 단계의 `price`, `priceGap`, `ratio` |
| `observation` | `lower`, `mid`, `upper`(20, 50, 80 백분위), `ruleCode`, `lookback`, `sample` |
| `unavailable` | `out_of_scope`, `excluded_asset`, `insufficient_price_history` |

### 관찰 구간

| 모드 | 표본 |
|---|---|
| 단타 | 최근 24시간 5분봉 종가 |
| 장기 | 최근 1년 일봉 종가 |

- 최소 표본은 기대 봉 수의 절반이다.

### 공통

| 항목 | 규칙 |
|---|---|
| `notPrediction` | `true` |
| 수익률, 거리 %, 도달 시점, 확률 | 없다 |
| 보유와 평단 | 거래 집계에서 읽는다 |
| 주식 미보유 | `out_of_scope` |
| 구간 기록 | 워커가 `smart_buy_zone`으로 남긴다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
