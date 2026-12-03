---
id: SRV-REQ-151
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > 목표 비중 > 규칙 범위와 성적 고지 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

목표 비중의 대상 밖 종목, 쓸 수 있는 돈의 한도, 함께 보이는 성적을 정의한다.

알트에는 목표를 주지 않고, 가진 현금 안에서만 부족 금액을 낸다.

---

## Feature Description

### 대상 밖

| 항목 | 동작 |
|---|---|
| 규칙 대상 | BTC, ETH |
| 보유 알트 | `excluded[]`(`no_record`, 평가금 포함). 부족, 초과, 금액을 만들지 않는다 |
| core 비중 | 알트 보유와 무관 |

### 돈의 한도

| 항목 | 동작 |
|---|---|
| `fundable` | max(0, 전체 - 코인 평가금) + core 초과분 |
| 부족 합이 넘음 | 같은 비율로 줄이고 `gapCapped: true` |
| 줄인 값이 5,000원 미만 | `no_room` |
| 목표 비중 | 줄이지 않는다 |

### 성적 고지

| 항목 | 내용 |
|---|---|
| 근거 | 행마다 σ와 규칙(목표 σ, 기본값 여부, 상한) |
| 과거 검산 | 사용자 목표 σ에 가장 가까운 기록, 비트코인 보유와 비교, 놓친 상승 3, 잃은 달 3 |
| 라이브 | `live`와 `liveMinWeeks: 30`. 30주 이상이면 `recordSource`가 `live`, 아니면 `backtest` |
| 알트 판정 | `altShare`. 채택 없음 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
