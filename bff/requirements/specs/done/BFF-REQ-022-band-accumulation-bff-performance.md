---
id: BFF-REQ-022
feature: F003
area: bff
kind: PERF
title: "투자 > 밴드 적립 > BFF 성능 정의"
priority: medium
labels: [성능 정의, 투자, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

밴드 적립 BFF의 성능을 정의한다.

경로마다 응답 시간 목표를 두고, BFF에는 캐시를 두지 않으며 서버 호출마다 최대 대기 시간을 둔다.

---

## Requirements

### 응답 시간

| 경로 | 목표 | 측정 p95 (2026-11-19) |
|---|---|---|
| `GET /api/app/plan/weekly` | 300ms | 12.8ms |
| `GET /api/app/plan/settings` | 100ms | 1.0ms |
| `PATCH /api/app/plan/settings` | 150ms | 3.8ms |
| `POST /api/app/plan/weekly/complete` | 150ms | 5.2ms |
| `GET /api/app/plan/monthly-summary` | 100ms | 1.3ms |

- BFF가 더하는 시간은 20ms 이하다.

### 동시 호출

- 이번 주 계획과 로고 조회는 동시에 부른다. 로고가 실패해도 계획은 보여준다.
- 모든 서버 호출에 최대 대기 시간을 둔다(BFF-REQ-021).
- 저장 요청은 다시 시도하지 않는다.

### 캐시

- BFF에 캐시를 두지 않는다. 개인 금액 응답은 `no-store`다.

### 응답 크기

- 전체 응답은 10KB 이하다. 측정값은 주간 계획 3,356B, 설정 1,083B, 월 합계 167B다.
- 자산 2개, 구간 5줄, 실패 사례 3건까지다.

### 기록

- 로그에 금액을 남기지 않는다.
- 밴드 카드를 보여주지 못한 횟수와 적립 완료 횟수는 보낼 곳이 정해지면 센다(`OPS-001`).
- 성능을 고칠 때는 전후 수치를 남긴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10 · 11 · 20~22 · 30~33 · 40~44 이 파일. FR-1~5 · 23(김치 프리미엄 따로 호출)은 서버 한 응답으로 바뀌어 없어짐
- **2026-11-19**: FR 대조 정리와 실측, to-do → done
- **2026-09-21**: 월 합계 예산과 캐시 정책 추가
