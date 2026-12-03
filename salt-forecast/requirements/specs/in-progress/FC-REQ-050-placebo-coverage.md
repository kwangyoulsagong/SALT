---
id: FC-REQ-050
split_from: FC-REQ-020
title: 예측 > 국내 주식 정확도 > 플라시보와 커버리지 리포트 기능 정의
feature: F011
area: forecast
kind: FUNC
priority: high
status: in-progress
created: 2026-10-09
source: requirements/reports/research/reports/국내 주식 코치 전망 설계.md · salt-forecast/requirements/specs/done/FC-REQ-009-kr-stock-daily-calendar.md "실력 감사"
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

`kr_backtest` 리포트의 플라시보와 커버리지 절을 정의한다.

게이트를 우연으로 통과하는 비율과 위, 아래 꼬리 이탈을 국면별로 보여 준다.

---

## Feature Description

### 플라시보

| 항목 | 정의 |
|---|---|
| 방식 | 날짜 블록 부호 뒤집기(종목 공통, 블록 ≥ h)로 게이트 전체를 다시 실행 |
| 거짓 발견 비율 | 귀무 평균 ÷ 관측 통과 |
| 국내 기준 | 20% 이하 |
| 코인 | 같은 측정을 싣고 게이트는 바꾸지 않는다(30%, p 0.080) |

---

### 커버리지

| 항목 | 정의 |
|---|---|
| 표본 | 매 h번째 관측 |
| 검정 | Kupiec, Christoffersen |
| 꼬리 | 위, 아래 따로(명목 각 5%), 날짜 클러스터 SE |
| 구분 | σ̂ 3분위, 국면별 |

| 국면 | 기간 |
|---|---|
| 공매도 금지 | 2023-11-06 ~ 2025-03-30 |
| 2026 고변동 | 2026-01-01 부터 |
| 평시 | 나머지 |

- 국면 라벨은 리포트에만 쓰고 모델과 게이트에는 넣지 않는다.
- 챔피언의 90% 폭은 평시보다 2026 에 약 1.5배다.

---

### 성능

| 항목 | 값 |
|---|---|
| 전체 2,605종목 `kr_backtest` | 약 15분, 최고 2.04GB(모델 9개) |
| 부분 실행 | `--symbols`, 단계 진행 로그 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-2, FR-9 이 파일 · FR-7, FR-8(보류), FR-10 FC-REQ-048 · FR-6, FR-11~13, FR-15 FC-REQ-049 · FR-3~5, FR-14 FC-REQ-050 · 투자자 순매수는 피처로 쓰지 않음
