---
id: FC-REQ-038
split_from: FC-REQ-009
title: 예측 > 국내 주식 전망 > 실현 변동성 기능 정의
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

국내 주식 실현 변동성 계산을 정의한다.

코인과 같은 EWMA 와 GARCH 도전자, QLIKE 채점, 같은 표를 쓰고 연율만 252 거래일이다.

---

## Feature Description

### 계산

| 항목 | 값 |
|---|---|
| 방식 | EWMA, GARCH 도전자(FC-REQ-006) |
| 연율 | 252 거래일 |
| 시세 끊김 | 거래일 달력 2 영업일 |
| 결과 | `forecast.realized_vol` |

- 예: 51종목 중 47개가 통과하고 4개는 `no_skill_vs_baseline` 이었다(도입 시점).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2~3, FR-8 이 파일 · FR-1, FR-4~7 FC-REQ-037 · FR-9 FC-REQ-038
