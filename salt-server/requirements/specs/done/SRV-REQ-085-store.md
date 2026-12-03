---
id: SRV-REQ-085
split_from: SRV-REQ-022
feature: F003
area: srv
kind: DATA
title: "플랜 > 적립 계획 > 설정 · 실행 행 스키마 정의"
priority: high
labels: [스키마 정의, 플랜]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

월 적립액 설정과 주별 실행 행의 저장 방식을 정의한다.

설정은 사용자당 하나이고, 실행 행은 계획을 읽을 때 채워진다.

---

## Data Definition

### plan_settings

| 항목 | 컬럼 · 규칙 |
|---|---|
| 월 적립액 | 사용자 설정 |
| 이전 월 적립액 | `previous_monthly_base_krw` |
| 적용 주 | `effective_week`. 저장은 다음 주부터, 첫 저장은 그 주부터 |

---

### 주별 실행 행

| 항목 | 규칙 |
|---|---|
| 유일 키 | `(userId, weekOf, symbol)` |
| 채우는 시점 | 계획을 읽을 때. `ON CONFLICT DO NOTHING` |
| 지난 주 마감 | 한 문장으로 처리한다 |
| 쓰기 | 행마다 나눠 쓰지 않고 한 문장씩 |
| 거래 기록 | 거래를 만들거나 고쳐도 실행 행은 바뀌지 않는다. 거래를 가리키는 컬럼도 없다 |

---

### 조회

| 조회 | 내용 |
|---|---|
| 연속 주차 · 누적액 | 시작 주부터 읽는다. 실측 0.08~0.15ms |
| 이번 달 합계 | `(userId, weekOf 가 그 달)` 의 합 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-022 의 Changelog 에 대응표가 있다
