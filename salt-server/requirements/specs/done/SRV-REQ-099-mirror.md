---
id: SRV-REQ-099
split_from: SRV-REQ-038
feature: F009
area: server
kind: API
title: 코치 > 매매 거울 API
priority: high
labels: [API 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

내 거래 습관을 숫자로 돌아보는 거울 API 를 정의한다.

표본이 20 보다 적어도 값은 주고 표본 수와 상태를 함께 알린다. 판정 문구는 없다.

---

## API Specs

모든 경로는 `/api/coach` 아래이고 로그인이 필요하다. 응답은 `{ success, message, data }` 형식이다. 금액(`*Krw`)은 원 정수, 비율(`*Rate`, `*Weight`)은 소수(0.28 = 28%), 수량은 소수 8자리다.

### GET /api/coach/mirror, GET /api/coach/mirror/kr-stock

코인과 국내 주식은 경로가 다르다. 각 측정은 `{ value, sampleSize, status }` 모양이다.

| 필드 | 설명 |
|---|---|
| `adherence` | 준수율, 지켰을 때와 어겼을 때 평균 수익률 |
| `disposition` | 이익과 손실을 실현한 비율, 이익과 손실 보유일 |
| `benchmark` | 실제 수익률과 그냥 들고 있었을 때, 수수료 몫과 시점 몫 |
| `tagCosts` | 태그별 비용 |
| `turnover` | 최근 1년 회전율, 올해 수수료, 기준값 |
| `brier` | 오를 확률 예측의 채점(전 기간) |
| `streak` | 지금 연속, 최장 연승과 연패, 연속 뒤 매수 크기 비교 |
| `timing` | 시간대 4구간과 요일 7개별 횟수, 승률, 평균 수익률, 순손익 |
| `lossAsymmetry` | 최근 20건에서 가장 큰 손실 ÷ 가장 큰 이익, `maxLossKrw`, `maxGainKrw`, `window` |
| `outcomeCount`, `outcomesComputedAt`, `minSample`, `asOf` | 기준 |

---

## API Integration

### 1. 계산 시점과 보유 비교

| 항목 | 동작 |
|---|---|
| 시점 | 요청 때 계산한다. 결과, 라벨, 태그만 배치가 저장한다 |
| 보유 비교 | 첫 거래일 구성을 그대로 든 것과 실제 시간 가중 수익률을 비교한다. 새로 넣은 돈은 같은 날 같은 비중으로 샀다고 가정한다 |

### 2. 연속과 시간대

| 항목 | 동작 |
|---|---|
| 연속 | 순손익 0 인 청산은 연속을 끊는다 |
| 사이즈 비교 | 연속 3건 이상 뒤의 매수 금액 평균 ÷ 그 밖의 평균. 비율 1.2 이상이고 연속 뒤 매수 20건 이상일 때만 `observed`. 자본 증가는 가르지 않는다 |
| 시간대 | `dawn`, `morning`, `afternoon`, `evening`(KST 6시간씩). 0시 정각 진입은 날짜만 적은 거래로 보고 뺀다 |
| 요일 | 전부 센다 |
| 거래 5,000건 초과 | 사이즈 비교만 `null` |
| 손실 비대칭 | 이익이나 손실 중 하나가 없으면 `null` |

### 3. 확률 예측 채점

| 항목 | 동작 |
|---|---|
| 비교 | 다시 볼 시각(없거나 지났으면 30일) 뒤 첫 종가와 적기 전 마지막 종가. 같으면 오르지 않은 것 |
| 값 | 평균 점수, 기준 0.25, 실력(1 − 평균 ÷ 기준), 빗나간 수, 만기 전, 채점 불가, 최근 빗나간 3건 |
| 저장 | 하지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-9, FR-10(Brier), FR-14, FR-16. 국내 확장은 `SRV-REQ-040` FR-47
- **2026-10-26**: 국내 거울 분리
- **2026-09-27**: 거울 구현, 연승과 시간대와 확률 채점 추가. 시각이 없어도 요일은 보여 줌
