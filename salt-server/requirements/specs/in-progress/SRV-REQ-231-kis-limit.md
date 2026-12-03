---
id: SRV-REQ-231
split_from: SRV-REQ-057
feature: F017
area: server
kind: FUNC
title: "시장 > KIS 호출 한도와 순서 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-11-10
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md (v2 FR-8)
---

## Summary

KIS 호출 속도, 동시 대기, 우선순위 순서를 정의한다.

우선순위가 낮은 요청도 오래 기다리면 앞으로 나와 굶지 않는다.

---

## Feature Description

### 속도

| 항목 | 동작 |
|---|---|
| `KIS_REQUESTS_PER_SECOND` 비움 | 모의 주소 초당 1, 실제 주소 초당 3 |
| `KIS_MAX_IN_FLIGHT` | 동시 대기 상한. 모의는 상한 없음 |
| 한도 초과 | 호출기가 잠시 멈춘다 |
| 기록 | 10분마다 `kr-provider-metrics` 에 오류율 |

### 순서

| 항목 | 동작 |
|---|---|
| 마감 | 줄에 선 시각 + 우선순위 × 30초 |
| 보내는 순서 | 마감이 이른 것부터 |
| 같은 순간 | 우선순위 순 |
| 지난 날 5분봉 | 백필 줄. 새 종목이 유니버스 1년 채움보다 먼저 |

- 모의 서버의 초과율은 초당 1건에서 6.5%다. 1% 이하는 `SRV-REQ-071` 이 맡는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3, FR-9 이 파일
