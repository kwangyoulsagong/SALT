---
id: SRV-REQ-080
split_from: SRV-REQ-020
feature: F003
area: srv
kind: FUNC
title: "적립 > 월 적립액 설정 기능 정의"
priority: high
labels: [기능 정의, 적립]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

월 적립액의 검증, 주간 금액 환산, 저장 반영 시점을 정의한다.

사용자는 월 적립액 하나만 바꾸고, 서버가 기본 배분과 주간 금액을 계산한다.

---

## Feature Description

### 입력과 환산

| 항목 | 동작 |
|---|---|
| 입력 | `monthlyBaseKrw` 하나 |
| 자산별 월 몫 | 월 적립액 × 서버의 기본 배분 |
| 주간 기본액 | 월 몫 × 12 ÷ 52. 1,000원 단위 반올림 |
| 환산 위치 | 서버 한 곳. 프론트와 BFF 는 환산하지 않는다 |

### 검증

| 경우 | 결과 |
|---|---|
| 정수 아님, 1,000원 단위 아님, 10,000원 미만, 100,000,000원 초과 | 422 `PLAN_BASE_AMOUNT_INVALID` 와 `field`, `min`, `max` |
| `bandConfig`, `thresholds`, `multipliers` 가 본문에 있음 | 422 `PLAN_BAND_READ_ONLY` |

### 밴드 표

| 항목 | 동작 |
|---|---|
| 조회 | 읽기 전용. `editable: false` |
| 사유 코드 | `hit_rate_on_default_band` |

### 저장 반영

| 상황 | 반영 |
|---|---|
| 수정 | 다음 주 계획부터 |
| 설정이 없던 첫 저장 | 그 주 계획을 바로 만든다 |

- 첫 저장과 수정은 같은 저장 동작이다. 온보딩 전용 경로는 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-70~76 이 파일
