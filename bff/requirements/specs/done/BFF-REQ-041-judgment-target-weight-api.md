---
id: BFF-REQ-041
feature: F010
area: bff
kind: API
title: "투자 > 판정 > 목표 비중 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-29
revised: 2026-12-03
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §4-3 6 · §9-4 · §10 슬라이스 5
---

## Summary

목표 비중 안내 API를 정의한다.

보유 종목과 BTC · ETH의 목표 비중, 지금과의 차이, 과거 성적과 실패 사례를 내려준다. 비중과 금액은 서버 값 그대로이고, 근거 · 과거 성적 · 실패 사례가 모두 있을 때만 비중을 내보낸다.

---

## API Specs

### GET /api/app/coach/target-weights

- 목표 비중 안내를 돌려준다. 로그인이 필요하다.

#### Response — 200

```json
{ "success": true, "data": { "status": "blocked", "reason": "disclosure_missing" } }
```

| `status` | 모양 |
|---|---|
| `ok` · `no_capital` | 아래 필드 |
| `blocked` | `reason`: `no_volatility` · `stale_inputs` · `disclosure_missing` |
| `unavailable` | 필드 없음 |

| 필드 (`ok` · `no_capital`) | 설명 |
|---|---|
| `basis` · `capitalKrw` · `capitalBelowHoldings` | 계산 기준(`investable_capital` · `crypto_value`) |
| `rows[]` | `symbol` · `held` · `core` · `sigma` · `btcBeta` · `priceKrw` · `targetWeight` · `currentWeight` · `gapWeight` · `gapCapped` · `targetValueKrw` · `currentValueKrw` · `gapValueKrw` · `gapQuantity` · `status`(`under` · `over` · `at` · `no_room`) · `stopPriceKrw` · `lossAtStopKrw` · `sigmaBand` |
| `excluded[]` | `symbol` · `held` · `reason`(`volatility_unavailable` · `price_unavailable` · `no_record`) · `currentValueKrw` |
| `totals` | `targetExposure` · `currentExposure` · `cashTargetWeight` · `targetBetaSum` · `betaCoveredWeight` · `lossAtStopTotalKrw` · `lossAtStopMonthlyBudgetRate` · `outsideRuleWeight` · `fundableKrw` |
| `record` | `target` · `strategy{cagr, vol, mdd, upside, exposureMean}` · `holdBtc{cagr, mdd}` · `claims{lessDrawdown, timing, targetHit}` · `missedUpside[]` · `worstMonths[]` · `window` · `preregKey` · `feeRatePerSide` |
| `altShare` | `preregKey` · `adopted` · `primaryTarget` · `candidates[]` · `survivorshipBias`. 알트의 목표 비중은 없다 |
| `live` · `recordSource` | 실제 운영 기록, `backtest` · `live` |
| 그 밖 | `targetVolatility` · `targetVolatilityIsDefault` · `maxSingleAssetWeight` · `expiresAt` · `volatilityAsOf` · `claim` · `asOf` |

#### Error

| 코드 | 경우 |
|---|---|
| 4xx | 서버의 거절 그대로 |

---

## API Integration

### 1. 요청 조건

- 서버 `GET /coach/target-weights`를 1.5초까지 기다리고 한 번 다시 시도한다.
- 화면이 떠나면 요청을 끊는다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 과거 성적이 빠졌거나 놓친 상승, 잃은 달 사례가 각 1건 미만 | `blocked`, `disclosure_missing` |
| 변동성이 없는 행, 모르는 상태, 0~1 밖 목표 비중 | 그 행을 뺀다. 남는 행이 없으면 `no_volatility` |
| 서버가 보여줄 수 없다고 함 | `stale_inputs`는 그대로, 그 밖은 `no_volatility` |
| `claims` 값이 `true`가 아님 | `false` |
| 등록 키나 후보가 없음 | `altShare: null` |
| 운영 기록이 30주 미만이거나 값이 빠짐 | `recordSource: "backtest"` |

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 5xx, 시간 초과, `orderExecution: false` 표시가 없음 | 200 `unavailable` |

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 목표 비중 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 2 · 4~7 이 파일 · FR-3 BFF-REQ-084
  - 첫 커밋 `d04bbd2` 메시지의 040은 `11e7a65`에서 041로 정정 (`BFF-REQ-040`은 F011)
- **2026-10-07**: 재료 정지 사유 `stale_inputs` 추가 (`1efb44d`)
- **2026-09-29**: 초판. 알트 규칙 밖과 운영 기록 추가 (`ae69599`)
