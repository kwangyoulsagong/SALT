---
id: FC-REQ-056
split_from: FC-REQ-028
title: 예측 > AI 코치 > 단타 방향 확률 시험 기능 정의
feature: F017
area: forecast
kind: DATA
priority: high
created: 2026-11-09
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

1시간, 4시간, 1일 방향 확률의 시험과 채점을 정의한다.

사전등록 `short-direction@5` 로 앞으로만 기록해 정해진 날짜에 판정한다. 통과한 시험이 없으면 화면에는 확률 대신 사유를 보인다.

---

## Feature Description

### 시험

| 항목 | 값 |
|---|---|
| 대상 | 코인 1h, 4h, 1d, 국내 1d |
| 대상 종목 | 코인 상위 50, 국내 상위 200 |
| 피처(코인) | `r1_z`, `r4_z`, `r24_z`, `day_z`, `value_z`, `btc_r1_z`, `rs24_z` |
| 피처(국내) | `r1_z`, `r5_z`, `r20_z`, `gap_z`, `value_z`, `clv`, `mkt_r1_z` |
| 확신 | 0.55 이상 오름, 0.45 이하 안 오름 |
| 통과 조건 | ECE ≤ 0.03, 확신 표본 300 이상, 기준 대비 BSS, 비용 뒤, 플라시보 |
| 기준 | 피처 없는 같은 보정 모델, 늘 많은 쪽 |
| 판정 날짜 | 2027-01-10, 02-09, 03-11(α 0.05/3). 마지막에도 표본이 모자라면 `below_min` |
| 출력 | `p_up`, `p_ref`, q10, q50, q90, 무효선, 만료 시각 |

- 과거 시험(`@1`, `@2`)은 통과한 시험이 없다(`cost`, `placebo_failed`, `no_skill`).
- 같은 기간을 본 시험이 통과해도 화면은 `awaiting_live` 다.

---

### 실행

| 항목 | 동작 |
|---|---|
| 매시 | `ops/live.sh` 의 `short_direction live`, 이어서 `replay` |
| 매일 | `short_direction test` |
| 코인 기록 지연 | 15분까지 |
| 놓친 시각 | 그 시각 전 적합과 그 시각까지의 봉으로 다시 쓴다(14일 안, 예측 코드가 같을 때만) |
| 코드 대조 | 디스크의 예측 코드가 적합 때와 다르면 실시간과 재생 모두 쓰지 않는다 |
| 채점 | 만료 예측을 `short_horizon_outcome` 에 한 줄 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-0, FR-2, FR-7 이 파일 · FR-1, FR-4 의 단타 채점 FC-REQ-056 · FR-3, FR-8 FC-REQ-057 · FR-4 점검 채점, FR-5, FR-6 FC-REQ-058 · FR-9~12 FC-REQ-059
