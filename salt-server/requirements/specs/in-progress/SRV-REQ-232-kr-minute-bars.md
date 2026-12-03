---
id: SRV-REQ-232
split_from: SRV-REQ-057
feature: F017
area: server
kind: FUNC
title: "시장 > 국내 분봉 보정 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-11-10
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md (v2 FR-8)
---

## Summary

국내 주식의 지난 분봉과 실시간 자리 밖 종목의 분봉을 채우는 동작을 정의한다.

서버가 켜지거나 깰 때도 돌고, 새로 들어온 종목은 과거 봉을 바로 받는다.

---

## Feature Description

### 보정

| 항목 | 동작 |
|---|---|
| 때 | 정기 회차, 서버 시작, 깸(일봉 뒤) |
| 새 종목 | 직전 날 유니버스 목록과 비교 |
| 새 종목의 채움 | 일봉 2년과 5분봉 29일. 낮은 우선순위 |
| 첫날 | 비교할 날이 없어 새 종목 0 |

### 실시간 자리 밖 종목

| 항목 | 동작 |
|---|---|
| 대상 | 실시간 41자리 밖 |
| 주기 | 장중 10분마다 돌아가며 |
| 조회 | 당일 분봉 30건 |
| 우선 | 실시간 자리 먼저 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4, FR-5 이 파일
