---
id: FC-REQ-019
title: 예측 > 성적 문구 > 판정 창과 빗나간 수 기록 기능 정의
feature: F009
area: forecast
kind: FUNC
priority: high
created: 2026-10-07
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md FR-33 · salt-server/requirements/specs/done/SRV-REQ-039-performance-claim-four-factors.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

게이트와 사건 반응 통계가 판정 창과 빗나간 수를 같이 남기는 동작을 정의한다.

성적 문구(SRV-REQ-039)의 기간과 빗나간 수를 판정할 때 저장한다. 판정과 채점 규칙은 바뀌지 않는다.

---

## Feature Description

### 변동 범위 게이트

| 항목 | 정의 |
|---|---|
| `miss_count` | 판정 창 안에서 90% 범위 밖이었던 수 |
| `window_from`, `window_to` | 짝지은 마지막 52개 `as_of` 의 첫 값과 끝 값. 표본이 0이면 NULL |

---

### 사건 반응 통계

| 항목 | 정의 |
|---|---|
| `window_from`, `window_to` | 표본 사건의 첫, 마지막 시각 |
| `miss_count` | 빗나간 수 전체 |
| `miss_judged` | 앞 사건이 10건 이상이라 판정한 대상 수 |

- 막힌 통계에도 값을 싣는다.
- 이전 `as_of` 행은 소급하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 이 파일 (DB-REQ-029 FR-25, F009 FR-33)
- **2026-10-07**: 작성, 완료(`a24e764`)
