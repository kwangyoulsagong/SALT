---
id: FC-REQ-045
split_from: FC-REQ-013
title: 예측 > 목표 비중 > core 라이브 원장 기능 정의
feature: F010
area: forecast
kind: FUNC
priority: high
created: 2026-09-29
source: pm/requirements/specs/in-progress/FEATURE-010-judgment-ledger-rule-check.md OQ 5 · FC-REQ-012 회고
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

core 모델 포트폴리오의 라이브 원장을 쓰는 동작을 정의한다.

2026-10-05 부터 매주 목표별 비중을 기록하고, 한 주 뒤 결과를 붙여 요약을 다시 계산한다. 기록은 바꾸지 않는다.

---

## Feature Description

### 비중 기록

| 항목 | 동작 |
|---|---|
| 시점 | 월요일 봉과 σ 가 둘 다 있을 때 |
| 목표 | 5개 |
| 작업 | `jobs/target_weight_live`, `ops/daily.sh` 단계 |
| 표 | `target_weight_live_weight`, `_outcome`, `_summary`, 뷰 `v_target_weight_live` |

---

### 결과 기록

| 상태 | 조건 |
|---|---|
| `ok` | t+7 봉으로 정상 계산 |
| `late` | 비중 기록이 24시간 넘게 늦음. 성적에서 뺀다 |
| `missing_bar` | t+7 뒤의 봉은 있는데 t+7 봉이 없음 |
| 기록 보류 | 마지막 봉이 t+7 에 닿지 않음. 그 목표의 뒷주도 미룬다 |

- 저장값과 다시 계산한 값이 다르면 `LedgerMismatch` 로 멈춘다.
- 라이브 30주 전에는 라이브 숫자로 문장을 쓰지 않는다(2027-05-03 전후).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 이 파일 · FR-5~6 FC-REQ-045 (DB-REQ-029 FR-21)
