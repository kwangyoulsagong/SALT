---
id: FC-REQ-032
split_from: FC-REQ-001
title: 예측 > 코인 전망 > 기준 모델 예측과 채점 기능 정의
feature: F008
area: forecast
kind: FUNC
priority: high
created: 2026-09-23
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

코인 변동 범위를 만들고 채점하는 동작을 정의한다.

기준 모델 둘의 분위수를 평균한 앙상블을 매일 예측하고, 기간이 지난 예측을 채점해 `forecast.prediction` 과 `forecast.score` 에 남긴다.

---

## Feature Description

### 모델

| 이름 | 방식 |
|---|---|
| 기준 A | 무작위 보행 정규분포 |
| 기준 B | 경험 분위수 |
| 앙상블 | A 와 B 의 분위수 평균 |

- 분위수는 학습 창 잔차만으로 보정한다(CQR 과 적응형 ACI).
- "자신 있을 때만" 방향을 판정하고, 임계는 학습 창 안에서 정한다.

---

### 워크포워드 백테스트

| 항목 | 동작 |
|---|---|
| 격자 | 주 격자(월요일 00:00 UTC) |
| 엠바고 | 예측 기간 h 주 |
| 저장 | `prediction` 과 `score` 에 `kind=backtest` |
| 리포트 | `reports/` 에 남긴다. 파일 날짜는 실행 시각의 KST 날짜다 |

---

### 매일 예측

| 항목 | 동작 |
|---|---|
| 예측 | 매일 `kind=live` 로 쓴다 |
| 채점 | 기간이 지난 예측을 채점한다 |
| 실행 | `ops/daily.sh` 의 `daily` 단계 |

---

### 누수 방지

- 누수 테스트 네 가지를 둔다. 미래 값을 흔들어도 과거 예측이 바뀌지 않아야 한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~2 이 파일 · FR-3~7, FR-9, FR-10 FC-REQ-032 · FR-8, FR-11 FC-REQ-033 · FR-1 의 프로젝트 구조는 salt-forecast 규칙 문서
