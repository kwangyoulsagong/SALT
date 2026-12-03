---
id: SRV-REQ-230
split_from: SRV-REQ-057
feature: F017
area: server
kind: FUNC
title: "시장 > 코인 5분봉 따라잡기 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-11-10
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md (v2 FR-8)
---

## Summary

컴퓨터가 잠들었다 깬 뒤 비어 있는 코인 5분봉을 채우는 동작을 정의한다.

채운 위치에서 앞으로 200개씩 받아, 최대 30일 구멍을 메운다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 정기 요청 | 200개. 거래소 상한 |
| 시작 | 채운 위치. 없으면 마지막 봉 시각 |
| 방향 | 앞으로 200개씩. 쪽마다 위치를 옮긴다 |
| 상한 | 30일 |
| 순서 | 보유와 관심, 거래대금 상위, 나머지 |
| 회차 상한 | 600호출(약 75초). 남으면 다음 회차 |
| 정기 수집의 위치 이동 | 창이 채운 위치에 닿을 때만 |
| 최악 | 30일 꺼짐에 약 28분 |

### 불변식

| 항목 | 동작 |
|---|---|
| 거래 없음 | 구멍이 아니다. 거래소가 봉을 준 구간만 센다 |
| 같은 봉 | 값이 같으면 다시 쓰지 않는다 |
| 깬 뒤 | 30분 안에 구멍 0 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2 이 파일
