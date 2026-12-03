---
id: FE-REQ-181
split_from: FE-REQ-041
feature: F011
area: fe
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §화면/프론트엔드 영향 · §슬라이스 순서 3
title: "투자 > 국내 주식 상세 > 호가 · 투자자 조회 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-10-08
revised: 2026-12-03
---

## Summary

호가와 투자자별 순매수의 조회 주기를 정의한다.

호가는 장이 열린 동안 자주, 투자자별 순매수는 드물게 다시 받는다.

---

## Feature Description

### 호가

| 상태 | 주기 |
|---|---|
| 장 시작 전 · 정규장 · 장 마감 동시호가 | 10초 |
| 서버가 처음 받는 중 | 2초 뒤 다시 |
| 그 밖의 시간 | 다시 받지 않는다 |
| 4xx | 멈춘다 |
| 화면이 안 보임 | 멈춘다 |

### 투자자

| 대상 | 주기 |
|---|---|
| 일별 순매수 (10거래일) | 30분 동안 새로 받지 않는다 |
| 오늘 프로그램 순매수 | 5분 |

- 잔량 비율이나 수급 해석 문구를 만들지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-041 에서 나눔
