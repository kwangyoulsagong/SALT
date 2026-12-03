---
id: SLICE-F009-9-CVAR-RISK-CONTRIBUTION
title: "투자 > 리스크 예산 > 흔들림 몫 · 나빴던 날 평균 슬라이스"
priority: medium
labels: [슬라이스, 투자]
created: 2026-10-29
revised: 2026-12-03
---

## Summary

리스크 예산의 흔들림 몫과 나빴던 날 평균 슬라이스를 정의한다.

코인과 국내 주식 보유를 합친 일간 수익률 행렬 위에 종목별 흔들림 몫과, 지난 250일 중 나빴던 날 5%의 평균 손실을 보여 준다.

---

## 범위

### 값

| 값 | 정의 |
|---|---|
| 흔들림 몫 | wᵢ(Σw)ᵢ ÷ wᵀΣw. 합은 1이고 음수는 흔들림을 줄인다 |
| 나빴던 날 평균 | 지금 비중을 최근 250거래일에 얹은 하루 수익률 중 아래 5%(올림)의 평균. 금액 = 비율 × 평가금. 날 수를 함께 준다 |

### 계약

| 항목 | 내용 |
|---|---|
| 경로 | `GET /api/coach/risk-budget`, `GET /api/app/coach/risk-budget` 의 `gauges.portfolioVolatility` |
| 추가 필드 | `contributions[]` · `tail`. 기존 필드는 그대로 |
| 화면 타입 | `RiskContributionView` · `TailLossView` 는 선택 필드 |

### 범위 밖

- 확률이나 예측으로 말하기. 지난 기록을 지금 보유에 얹은 값으로만 말한다
- 몫 상한이나 줄이라는 판정
- 별도 공분산 모델

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FR-26 (FEATURE-009) · FR-17 (SRV-REQ-038) · FR-14 (BFF-REQ-038) · FR-27 (FE-REQ-039) 이 파일
- **2026-10-29**: 신규 (`7789bcc` · `c81c248` · `6f19e4c`). 국내 주식(F011) 진입으로 착수, F011 FR-46 행렬 사용
