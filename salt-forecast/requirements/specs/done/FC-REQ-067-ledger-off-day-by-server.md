---
id: FC-REQ-067
feature: F010
area: forecast
kind: FIX
title: "예측 > 운영 점검 > 맥 꺼진 날 근거 기능 정의"
priority: high
labels: [기능 정의, 예측, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

판단 원장이 빈 날을 "맥 꺼짐"으로 볼 근거를 정의한다.

그날 서버가 한 번이라도 돌았으면 누락이고, 한 번도 안 돌았을 때만 꺼짐이다.

---

## Feature Description

### 근거

| 그날(UTC) 서버 회차 | 원장 없음 |
|---|---|
| 0회 | 꺼짐 — 정상으로 적는다 |
| 1회 이상 | 누락 — 결함 |

---

## Changelog

- **2026-12-21**: 신규 — FC-REQ-066 이 예측 작업 이력으로 갈음해 12-19(서버 856회 · 원장 0)를 꺼짐으로 적음
- 구현: `salt-forecast/src/salt_forecast/store/ops.py` · `salt-forecast/src/salt_forecast/domain/ops_health.py`
