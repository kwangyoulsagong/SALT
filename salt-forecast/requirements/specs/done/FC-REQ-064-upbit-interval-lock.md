---
id: FC-REQ-064
feature: F010
area: forecast
kind: FUNC
title: "예측 > 업비트 시세 수집 > 봉 길이별 작업 이름 기능 정의"
priority: high
labels: [기능 정의, 예측, 결함]
created: 2026-12-07
---

## Summary

업비트 시세 수집 작업의 이름(락 · 작업 기록)과 수집 상태 키를 봉 길이마다 나누는 동작을 정의한다.

1시간봉이 일봉과 같은 이름을 써서 매시 증분이 일봉 회차를 건너뛰게 했고, 그 성공이 운영 점검과 수집 상태를 채워 일봉이 12-03 봉에서 나흘 멈춘 것이 가려졌다.

---

## Background

- 일일 배치(`ops/daily.sh`)의 `ingest_prices`(일봉)와 매시 `ops/live.sh` 의 `ingest_prices --interval 1h` 가 같은 advisory 락 `ingest_prices` 를 잡았다. 시각이 겹치면 일봉이 "이미 실행 중 — 건너뜀"으로 0 을 돌려 실패로도 남지 않았다(로그 12-04T22:04Z · 12-06T19:52Z)
- 운영 점검(`ops_health`)의 `ingest_prices` 기대값과 `source_status('upbit')` 를 매시 1시간봉 성공이 채워 일봉 멈춤을 못 봤다
- 5분봉은 이미 `ingest_prices_5m` 으로 나뉘어 있었다(2년 백필이 1시간봉을 막던 같은 원인)

---

## Feature Description

| 봉 길이 | 작업 이름(락 · `job_run`) | `source_status` 키 | 운영 점검 |
|---|---|---|---|
| 일봉 `1d` | `ingest_prices`(그대로) | `upbit`(그대로) | 매일 · 26시간 |
| 1시간봉 `1h` | `ingest_prices_1h` | `upbit_1h` | 매시 · 3시간 |
| 5분봉 `5m` | `ingest_prices_5m`(그대로) | `upbit_5m` | 없음(전과 같음) |

- 봉 저장(`price_bar.source = 'upbit'`)은 바꾸지 않는다
- 서버는 `source_status` 를 읽지 않는다. 수집 모니터는 운영 점검 결과(`ops_check`)와 `source_status` 전체 목록만 읽는다

---

## Requirements

- FR-1: 봉 길이마다 작업 이름이 다르다 — 1시간봉 회차가 일봉 회차를 막지 않는다
- FR-2: 봉 길이마다 `source_status` 키가 다르다 — 일봉 신선도를 다른 봉 길이가 채우지 않는다
- FR-3: 운영 점검이 1시간봉을 매시 작업으로 따로 본다

## Acceptance Criteria

- 1시간봉 회차가 도는 동안 일봉 회차를 시작하면 건너뛰지 않고 돈다(main 은 건너뜀)
- 이름 · 상태 키 표 시험이 옛 이름 규칙으로 되돌리면 실패한다

## Out of Scope

- 오늘 08:31 일일 배치에서 묵은 일봉으로 돈 코인 예측 · 변동성 등 — 다음 일일 회차가 새 봉으로 다시 돈다

---

## Changelog

- **2026-12-07**: 새로 씀 · 구현 · done. `FC-REQ-062` 실데이터 검증 중 찾은 결함 — 같은 브랜치(사용자 결정)
- 구현: `salt-forecast/src/salt_forecast/jobs/ingest_prices.py`(`names`) · `salt-forecast/src/salt_forecast/domain/ops_health.py`
  - 검증: `salt-forecast/requirements/reports/checklists/FC-REQ-064.md`
