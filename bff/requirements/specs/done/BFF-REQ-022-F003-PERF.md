---
id: BFF-REQ-022
feature: F003
area: bff
kind: PERF
title: "투자 > 밴드 적립 > BFF 성능 정의"
priority: medium
labels: [성능 정의, bff, performance]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

적립 계획 API의 응답 시간과 캐시 기준을 정의한다.

BFF는 서버를 한 번 부르고 값을 옮기기만 하므로 부하가 작다.

## Requirements

### 응답 시간 (FR-42)

| 경로 | 목표 | 측정(p95) |
|---|---|---|
| 이번 주 계획 | 300ms | 12.8ms |
| 설정 읽기 | 100ms | 1.0ms |
| 설정 저장 | 150ms | 3.8ms |
| 적립 완료 | 150ms | 5.2ms |
| 이번 달 합계 | 100ms | 1.3ms |

- BFF가 더하는 시간은 20ms 이하다.

### 동시 호출 (FR-20~22)

- 이번 주 계획은 로고 조회와 동시에 부르고, 한쪽이 실패해도 계획은 보여준다.
- 모든 서버 호출에 최대 대기 시간을 둔다(`BFF-REQ-021`).
- 저장 요청은 다시 시도하지 않는다.

### 캐시 (FR-10 · FR-11)

- BFF에 캐시를 두지 않는다. 개인 금액 응답은 `no-store`다.

### 응답 크기 (FR-30~33)

- 자산 두 개, 구간 다섯 줄, 실패 사례 세 건까지다.
- 전체 응답은 10KB 이하다. 측정값은 계획 3,356B, 설정 1,083B, 합계 167B다.

### 기록 (FR-40 · FR-41 · FR-43 · FR-44)

- 로그에 금액을 남기지 않는다.
- 추천을 보여주지 못한 횟수와 적립 완료 횟수는 보낼 곳이 정해지면 센다(`OPS-001` FR-9).
- 성능을 고칠 때는 전후 수치를 남긴다.

### 해당 없음 (FR-1~5 · FR-23)

- 김치 프리미엄을 BFF가 따로 부르던 요구는 없어졌다. 서버 응답에 함께 온다.

## Changelog

- 관련 문서: `BFF-REQ-019`~`021` · `SRV-REQ-023`
- 구현: `app-plan.service.ts` · `plan.controller.ts` · 실측은 루트 `WEB-perf-req-close-slice.md`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 김프 병렬 FR 대체 · plan 다섯 경로 `no-store` · p95 · 얹는 지연 · 응답 크기 실측 · 카운터는 `OPS-001` FR-9 로 범위 이동. to-do → done
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. 이번 달 적립 합계 예산·캐시 정책 추가(B20), 로그 금액 금지에 월 적립액 포함(D9)
