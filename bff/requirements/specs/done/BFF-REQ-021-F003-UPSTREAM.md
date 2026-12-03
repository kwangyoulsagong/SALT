---
id: BFF-REQ-021
feature: F003
area: bff
kind: UPSTREAM
title: "투자 > 밴드 적립 > 서버 호출 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, bff, upstream]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

적립 계획 BFF가 서버를 어떻게 부르는지 정의한다.

서버 경로는 다섯 개다. 김치 프리미엄과 과거 성적은 이번 주 계획 응답에 함께 온다.

## API Specs

### 서버 호출 (FR-1~4)

| 서버 | 최대 대기 | 다시 시도 |
|---|---|---|
| `GET /api/plan/weekly` | 1.5초 | 안 함 |
| `GET /api/plan/settings` | 1.5초 | 안 함 |
| `GET /api/plan/monthly-summary` | 1.5초 | 안 함 |
| `PATCH /api/plan/settings` | 3초 | 안 함 |
| `POST /api/plan/weekly/complete` | 3초 | 안 함 |

- 주간 계획 읽기는 서버가 빠진 지난 주를 채울 수 있어 다른 조회보다 오래 기다린다.

## API Integration

### 1. 요청 조건

- 로그인 토큰을 서버에 그대로 전달한다.

### 2. 서버 값에 의존하는 것 (FR-10~13)

| 서버 값 | 없을 때 |
|---|---|
| `renderable` | 추천을 보여주지 않는다(`gate_missing`) |
| `asset` · `multiplier` · `reasonCode` | 그 항목을 뺀다(`item_dropped`) |

- 없는 값을 기본값으로 지어내지 않는다.
- 화면과 맞는 타입인지 시험이 확인한다.

### 3. Empty / Error (FR-5~8)

| 상황 | 결과 |
|---|---|
| 서버가 요청을 거절 | 오류 코드와 `field` · `min` · `max` 그대로 |
| 설정 전(`configured: false`) | 200 |

### 4. 하지 않는 것 (FR-20~23)

- 지표 서비스나 거래소를 직접 부르지 않는다.
- 배수와 금액을 계산하지 않고, 추천 표시 여부를 판정하지 않는다.
- 거래 기록 API를 부르지 않는다.

## Changelog

- 관련 문서: `SRV-REQ-021` · `BFF-REQ-019`
- 구현: `services/app-plan.service.ts`(`PLAN_READ_TIMEOUT_MS`)
  - 이전: `/kimchi-premium`(1.5s) · `/indicators` · `track-record` 호출, `trackRecordId`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-26**: 파일만 걸침 — 주간 계획 경로를 홈이 같이 읽음(계약 무변경). 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F000-desktop-dashboard-slice.md`
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 남은 FR 없음. in-progress → done
- **2026-11-19**: F003 v2 순서 3 구현(`feat/f003-v2-s3-plan-screen`) — 머리 블록(v2 차이). to-do → in-progress. 루트 `F003-v2-s3-plan-screen-slice.md`
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. `monthlySummary` 호출 추가(B20), FR-7·8(설정 422 · `configured: false` 전달 — D9) 추가, 계약 의존 표에 설정·월 합계 필드 추가
