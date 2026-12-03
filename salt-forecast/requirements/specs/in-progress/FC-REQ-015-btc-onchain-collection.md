---
id: FC-REQ-015
title: 예측 > 독립 데이터 > BTC 온체인 수집과 판정 기능 정의
feature: F010
area: forecast
kind: FUNC
priority: high
created: 2026-10-06
source: pm/requirements/specs/in-progress/FEATURE-010-judgment-ledger-rule-check.md 기능 요구 7 · 리서치 §7-2 · §7-4 · §7-6
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

Coin Metrics BTC 온체인 수집과 `onchain-regime@1` 판정을 정의한다.

온체인 과열 상한을 목표 비중에 씌워 쟀고 채택 없음이라 매일 수집만 한다. 화면에는 보이지 않는다.

---

## Feature Description

### 수집

| 항목 | 값 |
|---|---|
| 지표 | `CapMVRVCur`, `FlowInExNtv`, `FlowOutExNtv`, `AdrActCnt`, `HashRate`, `CapMrktCurUSD`, `PriceUSD`(1일) |
| 시각 | `observed_at` 은 그날, `available_at` 은 +2일 |
| 증분 | 지표별 마지막 관측 다음 날부터. 처음 본 값을 지킨다 |
| 저장 | `series_point` `cm:btc:*` |
| 실행 | `ingest_market`, 매일 |

---

### 판정

| 항목 | 값 |
|---|---|
| 방식 | MVRV 확장 분위로 core 목표 비중에 상한 |
| 결과 | ΔMDD +0.5% [−3.5, +1.1], ΔCalmar −0.02, 상한 16주 |
| 판정 | 채택 없음, 서버 목표 비중 무변경 |

- 상한은 2021 상반기에만 걸렸다.
- ETH 온체인 탐색은 돌리지 않았다.
- 거래소 입출금은 판정에 쓰지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~2, FR-5~6 이 파일 · FR-3~4, FR-7 FC-REQ-047
- **2026-11-19**: `CapMrktCurUSD`, `PriceUSD` 추가(FC-REQ-029)
- **2026-11-12**: 리포트 날짜를 KST 로
- **2026-10-06**: 작성, 채택 없음(`9b13d91`)
