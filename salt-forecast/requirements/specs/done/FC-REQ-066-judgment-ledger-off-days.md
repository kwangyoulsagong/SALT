---
id: FC-REQ-066
feature: F010
area: forecast
kind: FIX
title: "예측 > 운영 점검 > 판단 원장 빠진 날 기능 정의"
priority: high
labels: [기능 정의, 예측, 결함]
created: 2026-12-18
status: done (2026-12-18 — #296 머지 뒤 실행 트리 f84174bd 운영 점검 ok)
source: requirements/specs/in-progress/OPS-008-monitor-clean-on-sleep.md
---

## Summary

운영 점검이 서버 판단 원장(코인 라이브)의 빈 날을 세는 규칙을 정의한다.

최근 7일(어제까지) 중 원장이 없는 날을, 그날 이 맥이 깨어 있었는지로 가른다. 깨어 있었으면 결함, 하루 내내 꺼져 있었으면 꺼짐으로 적고 정상으로 둔다.

---

## Feature Description

### 빈 날 판정

| 상태 | 결과 |
|---|---|
| 첫 발행 전 | 세지 않는다 |
| 오늘 | 세지 않는다(아직 안 나왔을 수 있다) |
| 그날(UTC) 예측 작업이 한 번이라도 시작됨 · 원장 없음 | `missing` — `최근 7일 중 1일 없음(12-15)` |
| 그날 예측 작업 0회 · 원장 없음 | `ok` — `맥 꺼진 날 1일(12-12) — 표본에서 빠짐` |
| 둘이 섞임 | `missing` — `최근 7일 중 1일 없음(12-15) · 맥 꺼진 날 1일(12-12) — 표본에서 빠짐` |

- 깨어 있던 날 = 예측 자기 실행 이력에 시작 행이 있는 날. 서버 표를 새로 읽지 않는다
- 깨어 있던 날의 빈 날은 서버가 깨는 즉시 따라잡았어야 하는 날이다(12-13 23:29 UTC 부팅 → 12-13 발행)

---

## Changelog

- **2026-12-18**: 신규 — 12-12 하루 꺼짐(12-11 18:17 ~ 12-14 08:28 KST)을 결함으로 세던 것을 꺼짐으로
- 구현: `salt-forecast/src/salt_forecast/domain/ops_health.py` · `salt-forecast/src/salt_forecast/store/ops.py` · `salt-forecast/src/salt_forecast/scoring/ops_monitor.py` · `salt-forecast/tests/domain/test_ops_health.py`
