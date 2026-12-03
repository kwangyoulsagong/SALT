---
id: SRV-REQ-220
split_from: SRV-REQ-053
feature: F017
area: server
kind: FUNC
title: "시장 > 화면이 외부 호출을 기다리지 않기 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

화면 요청이 외부 호출을 기다리지 않는 동작을 정의한다.

받아 둔 값을 바로 주고 뒤에서 새로 받는다.

---

## Feature Description

| 대상 | 동작 |
|---|---|
| 국내 호가 | 받아 둔 값을 바로 주고 뒤에서 갱신. KIS 우선순위 `viewer`. 처음 보는 종목은 2초 넘으면 `pending` |
| 코인 상세 대시보드 | 15초 캐시. 지나면 받아 둔 값과 뒤 계산 |
| 국내 시세 표 | 유니버스 종목만 |
| 국내 소식 | 오늘이 비면 최근 7일 `scope: recent` |
| 늦음 | 받아 둔 값과 기준 시각 |

- 요청 경로는 저장값만 읽는다. 해설만 저장본이 없을 때 그 자리에서 만든다.
- 예: 호가 1.5~22초에서 15~190ms, 대시보드 1.9초에서 37~157ms.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-0 이 파일
