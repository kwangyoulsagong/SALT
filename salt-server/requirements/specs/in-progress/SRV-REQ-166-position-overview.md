---
id: SRV-REQ-166
split_from: SRV-REQ-028
feature: F006
area: srv
kind: FUNC
title: "투자 > 포지션 > 요약 · 자산 흐름 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

보유 포지션의 요약 숫자와 기간별 자산 흐름을 만드는 동작을 정의한다.

총 평가금, 손익, 원금, 보유 수, 최대 비중, 30일 수익률을 계산하고, 1주부터 1년까지의 흐름과 최대 낙폭을 보여 준다.

---

## Feature Description

### 요약 `GET /api/portfolio/position`

| 항목 | 동작 |
|---|---|
| 값 | 총 평가금, 평가 손익(금액, %), 투자 원금, 보유 수, 최대 비중(종목, %), 30일 수익률 |
| 원천 | 거래, 일봉, 뉴스를 따로 읽는다 |
| 일부 실패 | 실패한 부분만 `null` 이고 `flow_unavailable` 이나 `news_unavailable` 이 붙는다 |

---

### 흐름 `GET /api/portfolio/position/flow`

| 항목 | 동작 |
|---|---|
| `range` | `1w` \| `1m` \| `3m` \| `1y` |
| 값 | 그날의 실제 보유 수량 × 일봉 종가 |
| 최대 낙폭 | `pct`, `peakDate`, `troughDate` |
| 수익률과 낙폭 | 입출금 영향을 없앤 시간가중 지수로 계산한다 |
| 옛 `/performance` | `1d`, `7d`, `30d`, `90d`, `all`. 지금 수량 × 과거 가격 |

- 주문 기능, 예상 수익, 목표가는 없다. 모두 지난 사실이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-80, FR-81, FR-89 (SRV-REQ-028 에서 나눔)
- **2026-11-18**: 구현. 흐름은 새 경로로
