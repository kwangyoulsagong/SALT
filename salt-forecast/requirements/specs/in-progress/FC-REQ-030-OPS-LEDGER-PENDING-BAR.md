---
id: FC-REQ-030
title: 예측 > 목표 비중 > 늦은 봉 원장 처리 기능 정의
feature: F010
area: forecast
kind: FIX
priority: high
created: 2026-12-02
source: requirements/specs/in-progress/OPS-006-collect-monitor-app.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

수집이 늦을 때 라이브 원장 결과를 미루는 동작을 정의한다.

t+7 봉이 아직 안 들어온 주는 쓰지 않고, t+7 뒤 봉이 있는데 t+7 만 없을 때만 구멍으로 기록한다.

---

## Feature Description

### 판정

| 상황 | 결과 |
|---|---|
| `as_of` 까지의 마지막 봉이 t+7 전 | 쓰지 않고 그 목표를 멈춘다. 뒷주도 미룬다 |
| t+7 뒤 봉이 있고 t+7 봉이 없음 | `missing_bar` |
| 뒤 봉이 `as_of` 뒤에만 있음 | 구멍으로 판정하지 않는다 |
| 늦게 들어온 뒤 계산 | 처음부터 있었을 때와 같은 결과 |

- 원장은 불변이다. 쓰는 시점만 늦춘다.
- DDL 과 뷰는 바뀌지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~2 이 파일 · FR-3~6 FC-REQ-030-02 · FR-7(잘못 기록된 원장 5행 삭제)은 수동 SQL 대기
- **2026-12-02**: 작성, FR-1~6 구현(OPS-006 알림)
