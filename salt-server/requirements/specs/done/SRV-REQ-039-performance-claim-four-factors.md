---
id: SRV-REQ-039
feature: F009
area: server
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md FR-33 · requirements/reports/research/2026-09-24-fund-manager-coach.md E3
title: "코치 > 성적 4요소 값 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-10-07
revised: 2026-12-03
---

## Summary

서비스가 자기 판단의 과거 성적을 말할 때 함께 싣는 값 묶음(`claim`)을 정의한다.

성적이 나오는 자리마다 기간, 표본 수, 비교 기준, 빗나간 수가 한 묶음으로 실린다. 사용자 본인 기록에는 붙이지 않는다.

---

## Feature Description

### claim

| 항목 | 내용 |
|---|---|
| `period` | 처음 채점일부터 마지막 채점일까지 |
| `sample` | 표본 수 |
| `baseline` | 무엇과 비교했는지 |
| `misses` | 빗나간 수. `outOf` 는 맞고 틀림을 판정한 수 |

| 상태 | 값 |
|---|---|
| 정할 수 있음 | `{ present: true, … }` |
| 정할 수 없음 | `{ present: false, reason }`. 이유는 `no_sample`, `no_direction`, `not_recorded` |

---

### 비교 기준 코드

`same_action_always`, `naive_range`, `ordinary_days`, `all_gauge_days`, `hold_btc`

---

### 자리별 값

| 자리 | 값 |
|---|---|
| 종목 판단, 저장 추천, 성적표 | 첫 · 마지막 채점일. 빗나간 수 = 표본 - 적중. 관망 · 보유 · 리밸런싱은 기준이 `no_direction` |
| 게이지 줄 | 같은 종목 · 기간의 오른 비율(`baselinePositiveRate`, 표본 수 가중). 빗나간 수는 `no_direction` |
| 목표 비중 백테스트 | 등록한 기간의 월요일 수(455주), BTC 보유 기준. 빗나간 수 `not_recorded` |
| 목표 비중 라이브 | 첫 조정일부터 기준일까지의 주 수. 빗나간 수 `not_recorded` |
| 변동 범위, 주요 사건, 쏠림 신호 | 뷰의 기간과 범위 밖 수. 사건은 `outOf = miss_judged`. 열이 생기기 전 행은 `not_recorded` |

- 응답은 필드만 더한다. 목표 비중 응답에도 `claim` 이 실린다.
- 성적을 보여 줄지 막는 판정은 그대로다.

---

### 하지 않는 것

- 본인 기록(거울, 월간 복기, 보유 평가 손익)에는 4요소를 붙이지 않는다.
- 백테스트의 빗나간 수를 나중에 새로 정의해 세지 않는다.
- 기간을 최근 며칠로 잘라 계산하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~5 · 7 이 파일 · FR-6 SRV-REQ-101
- **2026-10-07**: 초판, FR-1~7 완료(`c541503` · `a24e764` · `cd616e7`). `DB-REQ-029` FR-25, `FC-REQ-019`, `BFF-REQ-042`, `FE-REQ-045`. 근거 `FEATURE-009` FR-33
