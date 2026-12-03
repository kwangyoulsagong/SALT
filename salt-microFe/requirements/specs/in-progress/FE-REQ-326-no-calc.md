---
id: FE-REQ-326
split_from: FE-REQ-027
feature: F004
area: fe
kind: FUNC
title: 투자 > AI 코치 > 계산하지 않기 기능 정의
priority: critical
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

화면이 숫자를 만들지 않는 규칙을 정의한다.

서버가 준 값에 부호, 퍼센트, 통화 표기만 한다.

---

## Feature Description

### 숫자

| 항목 | 동작 |
|---|---|
| 점수 | 서버 값만 |
| 승률, 평균 수익, 최대 낙폭 | 서버 값만 |
| 가격 차이 | 서버 값만. 받은 가격으로 퍼센트를 만들지 않는다 |
| 주문 전 계산 | 입력을 서버에 보내고 결과를 받는다 |
| 지난 시간 | 서버 값을 쓴다. 기기 시계로 다시 재지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
