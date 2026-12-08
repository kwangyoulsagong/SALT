---
id: FC-REQ-065
feature: F010
area: forecast
kind: FIX
title: "예측 > 목표 비중 라이브 원장 > 주간 비중 기록 시각 기능 정의"
priority: high
labels: [기능 정의, 예측, 결함]
created: 2026-12-08
source: salt-forecast/requirements/specs/in-progress/FC-REQ-013-target-weight-alt-risk-share.md
---

## Summary

목표 비중 라이브 원장의 주간 비중을 언제 쓰는지 정의한다.

이번 주 월요일 봉(00:00 UTC = 09:00 KST)이 마감했고 그 리밸런스 비중이 아직 없으면, 매시 회차(`ops/live.sh`)가 업비트 일봉을 받고 바로 쓴다. 매일 배치만 쓰던 때는 3주 연속(11-23 · 11-30 · 12-07) 마감(t+24h) 뒤에 써져 성적에서 빠졌다.

---

## Background

- 원장 정의: 리밸런스 시각 + 24시간 뒤에 쓴 비중은 `late` — 성적에서 뺀다(`target-weight@2` [live], `FC-REQ-013`)
- 매일 배치(`ops/daily.sh`, 20시간 게이트)는 맥이 깨는 아침 08:30 KST 무렵에 돈다. 월요일엔 봉 마감 전(08:30 < 09:00)이라 그 주 비중을 못 쓰고, 화요일엔 마감 30분 앞이라 맥이 늦게 깨면 넘긴다
- 실측(`target_weight_live_weight` 가장 이른 `recorded_at`): 11-23 주 t+24.4h · 11-30 주 t+55.5h · 12-07 주 t+24.7h(12-08 맥 기상 08:27 → 배치 09:33 → 비중 09:42)
- 운영 점검(`ops_check` `ledger:target_weight_live`)이 `late` 를 냈고 수집 모니터 F3 이 중단으로 보였다

---

## Feature Description

| 시각 | 이번 주 비중 기록 | 하는 일 |
|---|---|---|
| 월요일 봉 마감 전 | — | 아무것도 안 함 |
| 마감 뒤 · 아직 없음 | 없음 | 매시 회차: 업비트 일봉 증분(최근 3일) → `target_weight_live` |
| 마감 뒤 · 이미 있음 | 있음 | 아무것도 안 함(몇 초 판정만) |
| 마감 + 24h 뒤 · 아직 없음 | 없음 | 그래도 쓴다 — 늦음(`late`)이 빠짐(`missing`)보다 낫다 |

- 판정은 `domain/ops_health.weekly_weights_due`(운영 점검의 `last_monday` 와 같은 경계) · 게이트는 `jobs/due --weekly-weights`
- 봉이 아직 없으면 `weight_rows` 가 그 월요일을 건너뛰어 0행 — 다음 시간에 다시(불변 원장에 빈 비중이 박히지 않는다)
- 매일 배치의 `target_weight_live` 단계는 그대로 — 결과 · 요약 갱신을 맡는다

---

## Requirements

- FR-1: 월요일 봉 마감 뒤 첫 매시 회차가 그 주 비중을 쓴다
- FR-2: 이미 쓴 주는 매시 회차가 다시 돌리지 않는다
- FR-3: 봉이 아직 없으면 비중 0행 · 다음 회차가 다시 본다

## Acceptance Criteria

- 판정 표 시험: 월 09:02 KST · 마감 전 · 마감 뒤 · 이미 있음 · 라이브 시작 전
- 12-07 00:02 UTC 로 고정한 실 DB 패널에서 12-07 리밸런스 비중이 나온다(23:59 엔 안 나온다)

## Out of Scope

- 이미 늦게 쓴 세 주(11-23 · 11-30 · 12-07) — 불변 원장이라 고치지 않는다
- 맥 수면 자체(사용자 결정 2026-12-02 — 잠 방지 없음). 월요일 09:00 ~ 화요일 09:00 사이에 한 번이라도 깨어 있으면 된다

---

## Changelog

- **2026-12-08**: 새로 씀 · 구현 · done. 수집 모니터 F3 `목표 비중 원장 늦음` 을 따라가 찾음 — 루트 `requirements/specs/done/OPS-collect-findings-1208-slice.md`
- 구현: `salt-forecast/src/salt_forecast/domain/ops_health.py`(`weekly_weights_due`) · `salt-forecast/src/salt_forecast/jobs/due.py`(`--weekly-weights`) · `salt-forecast/ops/live.sh`, 시험 `salt-forecast/tests/domain/test_ops_health.py`
  - 검증: `salt-forecast/requirements/reports/checklists/FC-REQ-065.md`
