---
id: SRV-REQ-140
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > 주문 전 체크 > 위험 계산 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

주문 전에 비중과 손실을 계산해 보여 주는 동작을 정의한다.

계산해서 보여 줄 뿐 막지 않으며, 주문을 실행하는 길은 없다.

---

## Feature Description

### 계산

| 항목 | 내용 |
|---|---|
| 값 | 진입 후 비중, 상한 초과 여부, 최대 손실, 손익비, `maxLossOfTotalRate`(최대 손실 / 총자산) |
| 손절 입력 | 화면은 `stopLossRate`(-1.5, -3, -5, -8, -12%)를 보내고 서버가 손절 가격으로 바꾼다 |
| 목표가 | 선택 입력. 없으면 `riskRewardRatio: null`이며 기본값을 채우지 않는다 |

### 하지 않는 것

| 항목 | 규칙 |
|---|---|
| 차단 | `blocked`, `allowed` 필드가 없다 |
| 주문 | 주문 필드와 외부 링크가 없고 `orderExecution: false`다 |
| 잔여 현금 | 계산하지 않는다(현금 기록이 없다) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
