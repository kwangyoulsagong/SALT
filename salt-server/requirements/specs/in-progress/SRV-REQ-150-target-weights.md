---
id: SRV-REQ-150
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > 목표 비중 > 조회 API 정의"
priority: critical
labels: [API 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

비트코인과 이더리움의 목표 비중과 지금 비중의 차이를 주는 API를 정의한다.

변동성에 반비례해 나누는 정해진 규칙이며, 방향 판단과 확률은 없다.

---

## API Specs

### GET /api/coach/target-weights

- 로그인한 사용자.

#### Response — 200

| 필드 | 설명 |
|---|---|
| `status`, `basis` | 투자금이 없으면 `no_capital`. 투자금이 없고 코인만 있으면 `crypto_value` |
| 행 | 목표 비중, 지금 비중, 차이(원, 수량), `under`/`over`/`at`/`no_room`, 손절선, 손절 손실 |
| 합계 | 목표와 지금 노출, 현금 몫, 묶음 σ, 비트코인 베타 합과 `betaCoveredWeight`, `outsideRuleWeight` |
| `excluded[]` | 계산에서 뺀 종목과 사유 |
| `renderable`, `blockedReason` | `no_volatility`, `stale_inputs` |
| `orderExecution` | `false` |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 로그인 없음 |

---

## API Integration

### 1. 요청 조건

- 투자금은 `PUT /api/coach/risk-budget`의 `investableCapital`(0 초과 1조 이하, `null`은 지움)이다. 현금과 계좌는 연동하지 않는다.
- 투자금이 보유보다 작으면 보유 합을 전체로 보고 `capitalBelowHoldings`를 알린다.

### 2. 응답 → 화면 매핑

| 값 | 규칙 |
|---|---|
| 몫 | s_i = (1/σ_i) / Σ(1/σ_j) |
| 묶음 σ | Σ s_i σ_i |
| 노출 | min(1, 목표 σ / 묶음 σ) |
| 목표 비중 | min(노출 × s_i, 한 종목 상한). 잘린 몫은 현금 |
| σ | `v_realized_vol.ewma`(λ 0.94 연율) |
| `at` | 차이가 5,000원 미만 |
| 수량 | 부족은 내림, 초과는 올림 |
| 손절선 | 기준가 × exp(-σ√(20/365)). 손실에는 양쪽 수수료 0.05% |
| 손실 예산 | 모두 손절선에 닿을 때 손실 / 이번 달 남은 손실 예산 |
| 무효 조건 | 다음 월요일 09:00(한국), σ ±25%, 손절가 |
| 문구 | 지시 문구 없이 숫자와 상태 코드만 |

### 3. Empty / Error

| 상황 | 결과 |
|---|---|
| σ 없음(이력 부족, 시세 끊김, 3일 넘음) | `excluded[]`. 0으로 채우지 않는다 |
| 30분 넘은 시세 | `price_unavailable` |
| 전부 못 냄, 시세가 멈췄거나 σ가 3일 넘음 | `stale_inputs` |
| 그 밖에 전부 못 냄 | `no_volatility` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
