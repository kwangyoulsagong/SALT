---
id: FC-REQ-048
split_from: FC-REQ-020
title: 예측 > 국내 주식 정확도 > 유니버스와 데이터 위생 기능 정의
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

국내 예측의 대상 종목과 일봉 위생 규칙을 정의한다.

각 `as_of` 시점의 거래대금으로 대상을 정해 지금 시총 순위로 과거를 고르지 않는다.

---

## Feature Description

### 유니버스 `kr-universe@1`

| 항목 | 값 |
|---|---|
| 대상 | 상장 보통주 |
| 조건 | 일봉 250개 이상, 20거래일 평균 거래대금 10억 원 이상(그 `as_of` 시점) |
| 원천 | 서버 전 종목 일봉(SRV-REQ-040) |

- 예: 격자당 대상 중앙값 973종목.

---

### 수정주가와 끊김

| 상황 | 처리 |
|---|---|
| 서버가 과거를 다시 씀 | 서버가 그 종목 이력을 바꾸고, 예측은 전부 다시 옮긴다 |
| 수정되지 않은 병합(상승 1.31배 초과) | `as_of` 까지의 끊김부터 자르고 걸친 라벨은 뺀다 |
| 국내 달력 원천이 멈춤 | 평일을 거래일로 가정해 신선도를 판정한다 |

- 상장폐지 종목의 오프라인 생존편향 평가는 보류 상태다. 라이브 아래 꼬리 이탈이 백테스트보다 뚜렷하게 크면 다시 연다. 화면과 API 경로에는 쓰지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-2, FR-9 이 파일 · FR-7, FR-8(보류), FR-10 FC-REQ-048 · FR-6, FR-11~13, FR-15 FC-REQ-049 · FR-3~5, FR-14 FC-REQ-050 · 투자자 순매수는 피처로 쓰지 않음
