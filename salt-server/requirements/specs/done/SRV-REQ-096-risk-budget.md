---
id: SRV-REQ-096
split_from: SRV-REQ-038
feature: F009
area: server
kind: API
title: 코치 > 리스크 예산 API
priority: high
labels: [API 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

손실 예산을 정하고 지금 위험 수준을 게이지로 보는 API 를 정의한다.

예산을 넘어도 막지 않는다. 확률은 주지 않는다.

---

## API Specs

모든 경로는 `/api/coach` 아래이고 로그인이 필요하다. 응답은 `{ success, message, data }` 형식이다. 금액(`*Krw`)은 원 정수, 비율(`*Rate`, `*Weight`)은 소수(0.28 = 28%), 수량은 소수 8자리다.

### GET, PUT /api/coach/risk-budget

`PUT` 본문. 보내지 않은 값은 그대로 두고 `null` 은 지운다.

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `monthlyLossBudget`, `perTradeMaxLoss` | X | `{ amount, unit: krw\|percent }`. percent 는 0~1 |
| `targetVolatility` | X | 0 초과 2 이하 |
| `maxSingleAssetWeight` | X | 0.05~1. `null` 이면 기본 0.6 |
| `investableCapital` | X | 투자 가능 자본(원), 1조 이하 |

| 필드 | 설명 |
|---|---|
| `settings` | 저장한 예산과 원 환산, 목표 변동성, 종목 상한, 투자 가능 자본 |
| `totalValueKrw` | 평가금 |
| `gauges.drawdown` | 이번 달(KST) 낙폭. `budgetKrw`, `usedKrw`, `usedRate`, `monthPnlKrw`, `missingCloses` |
| `gauges.concentration` | 가장 큰 종목과 비중, 상한 |
| `gauges.turnover` | 최근 365일 회전율, 올해 수수료, 거래 수 |
| `gauges.btcBeta` | `betaSum`, `btcEquivalentKrw`, `coveredWeight`, `missingSymbols` |
| `gauges.portfolioVolatility` | 보유를 합친 변동성 범위, `contributions`, `tail` |
| `market` | 비트코인 200일선, 고변동 확률, 365일 낙폭, 관문, 다음 FOMC 나 CPI. 3일 넘게 묵으면 `null` |
| `scenarios` | 충격 −10, −30, −50% 손실과 과거 구간 `2022-11-ftx` |
| `monthStart`, `asOf` | 기준 |

`contributions[]` 는 `{ symbol, assetType, name, logoUrl, weight, share }` 이고 몫 합은 1 이다(음수는 흔들림을 줄이는 종목). `tail` 은 `{ fraction, days, averageRate, averageKrw, worstRate, worstOn }` 이다.

---

## API Integration

### 1. 게이지 계산

| 항목 | 동작 |
|---|---|
| 베타 | 평가금 비중 × 90일 비트코인 베타의 합. 모르는 베타는 1 로 채우지 않는다 |
| 변동성 재료 | 최근 400일 일봉 |
| 흔들림 몫 | 실현 공분산 분산을 종목별로 나눈 값 |
| 나빴던 날 | 지금 비중을 최근 250개 날짜에 얹은 하루 수익률 아래 5% 평균. 국내 보유가 있으면 거래일 축 |
| 시장 관문 | 알려 주기만 하고 아무것도 막거나 줄이지 않는다 |
| 과거 구간 | 2022-11-05 부터 11-21 까지 종가 수익률을 지금 코인 보유에 얹는다. 일봉이 없는 종목이 있으면 그 구간만 `insufficient_data` |
| 부분 실패 | 실패한 항목만 비우고 나머지는 준다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5, FR-10(시나리오, 종목 상한), FR-15, FR-17. 국내 확장은 `SRV-REQ-040` FR-46
- **2026-10-29**: 흔들림 몫과 나빴던 날 평균 추가
- **2026-10-26**: 합산 변동성 게이지 추가
- **2026-09-27**: 시나리오와 종목 상한 추가
- **2026-09-24**: 처음 구현. 이후 게이지가 3개에서 5개로 늘고 측정 2개가 붙음
