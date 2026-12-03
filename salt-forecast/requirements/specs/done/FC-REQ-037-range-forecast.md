---
id: FC-REQ-037
split_from: FC-REQ-009
title: 예측 > 국내 주식 전망 > 변동 범위 예측과 채점 기능 정의
feature: F011
area: forecast
kind: FUNC
priority: high
created: 2026-10-08
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §F FR-80~83
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

국내 주식 변동 범위의 예측, 채점, 게이트 동작을 정의한다.

코인과 같은 엔진으로 만들되 모델 버전을 따로 두어 보정, 채점, 게이트가 섞이지 않는다.

---

## Feature Description

### 모델

| 버전 | 역할 |
|---|---|
| `kr-rw-normal@0.1.0` | 기준 |
| `kr-har-range@0.1.0` | 챔피언(FC-REQ-020) |

- 주당 봉 수는 5, 간격 상한은 없다.
- LightGBM 은 쓰지 않는다.

---

### 작업

| 작업 | 동작 |
|---|---|
| `kr_backtest` | 워크포워드 백테스트, 리포트 `reports/kr-backtest-<날짜>.md` |
| `kr_daily` | 라이브 예측, 채점, 게이트 |

---

### 게이트

| 항목 | 값 |
|---|---|
| 표본 | 주 첫 거래일 `as_of` 만 |
| 신선도 | 2 영업일(여유 1) |
| 풀링 검정과 종목 거부권 | FC-REQ-020 |

- 실행: `ops/daily.sh` 의 `ingest_kr_stock`, `kr_daily`, `kr_volatility` 단계. 운영 점검이 세 단계를 감시한다.
- 화면의 카드 문구는 이 시간 규칙을 그대로 안내한다(FE-REQ-041).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2~3, FR-8 이 파일 · FR-1, FR-4~7 FC-REQ-037 · FR-9 FC-REQ-038
