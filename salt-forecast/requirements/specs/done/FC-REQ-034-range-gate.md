---
id: FC-REQ-034
split_from: FC-REQ-004
title: 예측 > 코인 전망 > 변동 범위 게이트 기능 정의
feature: F008
area: forecast
kind: DATA
priority: high
created: 2026-09-23
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

변동 범위 카드만 따로 여는 게이트를 정의한다.

방향 성적과 별개로 범위의 보정 상태를 판정해 `range_renderable` 과 `range_blocked_reason` 을 남긴다.

---

## Feature Description

### 판정

| 항목 | 동작 |
|---|---|
| 결과 | `forecast.gate` 의 `range_renderable`, `range_blocked_reason` |
| 방향 게이트와의 관계 | 서로 따로 판정한다 |
| 국내 주식 | 풀링 검정과 거부권 결과도 같이 적용한다(FC-REQ-020) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~6, FR-8 이 파일 · FR-7 FC-REQ-034
