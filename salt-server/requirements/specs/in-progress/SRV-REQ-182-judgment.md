---
id: SRV-REQ-182
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "코치 > 국내 주식 > 종목 판단 · 채점 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

국내 주식 종목 판단을 보여 주고 채점하는 동작을 정의한다.

판단은 숨기지 않고 부족한 점을 꼬리표로 붙이며, 성적은 코인과 따로 센다.

---

## Feature Description

### 보이기

| 항목 | 동작 |
|---|---|
| 보는 사람 | 로그인 사용자. 전망만 소유자 |
| 일봉 120개 미만이나 일봉 지표 없음 | 판단과 함께 꼬리표 `insufficient_history`(`have`, `need`) |
| 입력이 1거래일 넘게 밀림 | 꼬리표 `stale_inputs`. 기준은 16시 종가 확정 |
| 단타 | 연다. 원장에 남겨 다음 거래일 종가로 채점 |
| 신호 이름 | `kr_stock.<mode>.<action>` |
| 원장 | `judgment_ledger.asset_class` 로 코인과 나눈다 |
| 지표 | 대상 종목의 5분, 1시간, 일 지표. 실패해도 코인 지표는 돈다 |

---

### 채점

| 항목 | 동작 |
|---|---|
| 장기 만기 | 판단 30일 뒤 그 날 이전 마지막 거래일 종가 |
| 시각 | 16시 이후. 평일인데 봉이 없으면 3일 기다린 뒤 앞 거래일 |
| 비용 | 매도일 거래세와 수수료 한쪽 (SRV-REQ-183) |
| 성적표 | `assetClass` 로 나눈다 |

---

### 과거 검산

| 항목 | 동작 |
|---|---|
| 쓰는 때 | 라이브 표본이 20개 미만이면 과거 검산(표본 20, 판단 달 12 이상) |
| 표시 | `trackRecord.sampleOrigin: live \| backtest`. 합치지 않는다 |
| 규칙 | 하락과 RSI 저점이면 관찰, 과열이면 피하기 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-37, FR-43, FR-60~66 (SRV-REQ-040 에서 나눔). 사전등록 `kr-judgment-backtest@1` · `@2` · `rule-ic-kr@1`
- **2026-11-10**: 판단을 늘 보이고 꼬리표로(FEATURE-017 v2), 단타와 원장 국내 행, 소유자 제한 해제
- **2026-10-26**: 국내 과거 검산 표본
- **2026-10-08**: 국내 판단 첫 구현
