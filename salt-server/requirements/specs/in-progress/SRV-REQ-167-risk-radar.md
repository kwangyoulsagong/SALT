---
id: SRV-REQ-167
split_from: SRV-REQ-028
feature: F006
area: srv
kind: FUNC
title: "투자 > 포지션 > 리스크 레이더 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

포지션의 위험을 네 축 점수로 만드는 동작을 정의한다.

집중도, 변동성, 낙폭, 뉴스를 0 ~ 100 점으로 내고 상한 이상이면 넘음으로 표시한다. 재료가 모자란 축은 0 이 아니라 비워 둔다.

---

## Feature Description

### 축

| 축 | 계산 | 만점 기준 | 상한 | 기간 |
|---|---|---|---|---|
| `concentration` | 최대 비중(%) | 100% | 60 | 지금 |
| `volatility` | 보유 가중 일간 수익률 표준편차의 연율 | 80% | 60 | 30일 |
| `drawdown` | 최대 낙폭 | 50% | 60 | 90일 |
| `news` | 보유 종목 부정 기사 비중 | 100% | 40 | 7일 |

- 축마다 `value`, `raw`, `limit`, `breached`, `reasonCode`, `subject` 를 보낸다.
- `reasonCode` 는 `over_limit` \| `within_limit` \| `insufficient_data` 다.
- 상한과 기간은 설정 `PORTFOLIO_RADAR_*`, `PORTFOLIO_*_DAYS` 다. 사용자마다 다르지 않다.
- 현금 비중 축은 없다.

---

### 재료 부족

| 축 | `value: null` 이 되는 때 |
|---|---|
| 변동성 | 하루 수익률이 20개 미만 |
| 뉴스 | 감성이 붙은 기사가 3건 이상인 보유의 비중 합이 50% 미만 |

- 국내 주식 제목에는 감성이 없어 국내 종목만 가지면 뉴스 축이 비어 있다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-82~84 (SRV-REQ-028 에서 나눔)
- **2026-11-18**: 구현
