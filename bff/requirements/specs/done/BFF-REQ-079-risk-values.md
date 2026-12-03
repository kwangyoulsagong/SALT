---
id: BFF-REQ-079
split_from: BFF-REQ-039
feature: F010
area: bff
kind: API
title: "투자 > 판정 > 위험 값 · 가격선 근거 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-29
revised: 2026-12-03
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §9-4 · §10 슬라이스 3
---

## Summary

판정 화면의 위험 값, 시장 국면, 손익 비대칭, 가격선 근거, 거래소 경고를 정의한다.

BFF는 서버가 좋다고 말하지 않은 값을 좋게 바꾸지 않는다.

---

## API Specs

### GET /api/app/coach/risk-budget

- `gauges.btcBeta`와 `market`이 있다(`BFF-REQ-075`).

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `gauges.btcBeta` | object | `status`, `betaSum`, `btcEquivalentKrw`, `coveredWeight`, `missingSymbols` |
| `market` | object \| null | `asOf`, `trendOpen`, `btcClose`, `btcSma200d`, `highVolProbability`, `drawdown365dRate`, `gateAdopted`, `nextEvent`, `preregKey` |

### GET /api/app/coach/mirror

- `lossAsymmetry`가 있다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `lossAsymmetry` | object \| null | `ratio`, `maxLossKrw`, `maxGainKrw`, `window` |

### GET /api/app/ai-coach/detail

- 종목 판단. 가격선 근거 `basis`(`volatility` \| `fixed`)와 거래소 경고 `exchangeFlag`가 있다. 코치 리포트 `exitPlans[]`와 `/api/app/profit-plan`에도 `basis`가 있다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `exchangeFlag` | object \| null | `warning`, `cautions[]`, `fetchedAt` |

---

## API Integration

### 1. 요청 조건

- 각 API의 대기 시간을 따른다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 비트코인 환산 합이 없음 | `insufficient_data`. `exceeded`를 붙이지 않는다 |
| 국면의 `asOf`가 없음 | `market: null` |
| 200일선이 없음 | `trendOpen: null` |
| 다음 일정 | `fomc` · `cpi`만 |
| 손익 금액 부호가 뒤집힘 | `null` |
| 모르는 가격선 근거 | `basis`를 뺀다 |
| 거래소 투자유의 | 판정을 막는 쪽으로만 고친다(`exchange_warning`) |
| 판단 재료가 멈춤 | 서버 사유 `stale_inputs`를 그대로 |

### 3. 조회 동작

- 계산과 판정은 하지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 5xx | 200 `unavailable` |
| 4xx | 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 판정 화면 | 위험 값과 경고 |

### 6. 검증

- 서버 값만 옮긴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 · FR-6 · FR-7 이 파일
- **2026-11-10**: F018 주석 정정(`ADR-011`)
- **2026-10-30**: 수익률 분포 전달(FR-8)
- **2026-10-08**: 국내 주식 묶음과 `assetClass`
- **2026-10-07**: `stale_inputs` 통과(FR-7)
- **2026-09-30**: 거래소 투자유의 표시(FR-6)
- **2026-09-29**: 초판(`78652d5` · `afd29af`). 관련: `SRV-REQ-024` · `SRV-REQ-025` · `FE-REQ-040`
