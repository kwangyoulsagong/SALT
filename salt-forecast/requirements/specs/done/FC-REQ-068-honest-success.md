---
id: FC-REQ-068
feature: F010
area: forecast
kind: FIX
title: "예측 > 운영 > 수집 성공 판정 기능 정의"
priority: high
labels: [기능 정의, 예측, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

예측 수집의 성공 판정과 정기 작업의 기준을 정의한다.

받은 것이 없는데 성공으로 남는 길을 막고, 매일 도는 작업은 모두 점검 대상에 둔다.

---

## Feature Description

### 성공 판정

| 원천 | 성공이 아닌 때 |
|---|---|
| 뉴스 피드 | 한글 검색 묶음이나 영문 묶음이 통째로 실패 |
| 국내 5분봉 | 정규장인데(개장 30분 뒤부터) 가장 새 봉이 30분보다 오래됨 |

### 정기 작업 기준

- `daily.sh` 의 모든 단계와 매시 단타 예측 · 재생을 점검한다

### 매시 회차

- 단타 예측이 실패해도 실행 트리를 맞춘다. 종료 코드는 1

---

## Changelog

- **2026-12-21**: 신규 — 성공으로 남던 실패 셋과 기준 없던 작업 20개
- 구현: `salt-forecast/src/salt_forecast/ingest/rss.py` · `salt-forecast/src/salt_forecast/ingest/krx_minutes.py` · `salt-forecast/src/salt_forecast/jobs/news.py` · `salt-forecast/src/salt_forecast/jobs/ingest_kr_minutes.py` · `salt-forecast/src/salt_forecast/domain/ops_health.py` · `salt-forecast/ops/live.sh` · `salt-forecast/ops/live.test.sh` · `salt-forecast/tests/ingest/test_rss.py` · `salt-forecast/tests/ingest/test_krx_minutes.py` · `salt-forecast/tests/domain/test_ops_health.py`
