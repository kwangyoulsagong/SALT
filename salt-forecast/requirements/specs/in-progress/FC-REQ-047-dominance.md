---
id: FC-REQ-047
split_from: FC-REQ-015
title: 예측 > 독립 데이터 > 도미넌스 스냅샷 기능 정의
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

CoinGecko 도미넌스를 매일 저장하는 동작을 정의한다.

무료 이력이 없어 과거를 만들지 않고 스냅샷을 쌓아 `dominance@1` 라이브 통계에 쓴다.

---

## Feature Description

### 스냅샷

| 항목 | 값 |
|---|---|
| 원천 | CoinGecko `/global` |
| 값 | BTC, ETH 도미넌스, 전체 시가총액 |
| 시각 | `observed_at` 은 `updated_at`, `available_at` 은 받은 시각 |
| 갱신이 6시간 넘게 멈춤 | 실패 |
| 저장 | `series_point` `cg:*` |

- 라이브 통계(도미넌스 4주 변화 대 다음 주 알트 − BTC)는 2027-05-17 전에는 계산하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~2, FR-5~6 이 파일 · FR-3~4, FR-7 FC-REQ-047
