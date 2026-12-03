---
id: SRV-REQ-079
split_from: SRV-REQ-020
feature: F003
area: srv
kind: FUNC
title: "적립 > 주 생성과 실행 기록 기능 정의"
priority: high
labels: [기능 정의, 적립]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

적립 주의 경계, 주 계획 생성, 실행 기록, 연속 주차를 정의한다.

주는 KST 월요일에 시작하고, 사용자가 `이번 주 적립 완료` 를 눌러야 실행으로 남는다.

---

## Feature Description

### 주 경계

| 항목 | 동작 |
|---|---|
| `weekOf` | 그 주의 KST 월요일 날짜 |
| 일요일 23:59 | 그 주 |
| 월요일 00:01 | 다음 주 |
| 주기 | 주 단위만 |

### 주 생성

| 항목 | 동작 |
|---|---|
| 시점 | 읽을 때 없는 주를 채운다 |
| 동시 요청 | 15개가 겹쳐도 중복 0 |
| 열지 않은 지난 주 | `skipped`. 그 주 예측 행이 있으면 그 배수, 없으면 정액 |

### 실행 기록

| 항목 | 동작 |
|---|---|
| 방식 | 수동 체크만 |
| 대상 | 이번 주만 |
| `executedKrw` | 종목별로 받는다. 없으면 `plannedKrw` |
| 시각 | `recordedAt` |
| 거절 | 음수이거나 주간 기본액의 10배 초과면 422 `PLAN_EXECUTION_INVALID` |
| 지난 주 체크 | 422 `PLAN_WEEK_NOT_CURRENT` |
| 설정 전 | 422 `PLAN_NOT_CONFIGURED` |

### 연속과 누적

| 항목 | 동작 |
|---|---|
| 연속 주차, 누적액 | 계산해서 준다. 점수나 등급은 없다 |
| 건너뛴 수 | 최근 12주의 `skipped` 수 |
| 미실행 | `skipped`. 탓하는 문구 없음 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-30~33, FR-40~45 이 파일
