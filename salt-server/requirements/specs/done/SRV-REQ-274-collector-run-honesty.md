---
id: SRV-REQ-274
feature: F011
area: backend
kind: FIX
title: "시장 > 수집 > 실행 기록 · 주말 대조 기능 정의"
priority: high
labels: [기능 정의, 시장, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

수집 회차가 못 받은 몫을 실행 기록에 남기는 방식과 전 종목 일봉의 주말 대조를 정의한다.

종목마다 삼킨 실패를 회차가 말하고, 대조는 토요일을 놓치면 일요일이 한다.

---

## Feature Description

### 실행 기록

| 작업 | 남기는 것 |
|---|---|
| 투자자 동향 | 받은 종목 / 대상 · 못 받은 수 · 양보 |
| 국내 일봉 | 실패 종목 수 |
| 코인 봉 · 기술 지표 | 실패 종목 수. 전부 실패하면 회차 실패 |

### 주말 대조

- 토 · 일 중 처음 도는 회차가 전 종목 앞쪽 끝을 한 번 대조한다. 끝까지 마치면 같은 주말에는 다시 하지 않는다

### 실시간 접속의 정각 끊김

- 증권사가 장중 매시 정각 직후 접속을 끊는다. 1초 뒤 다시 붙고, 그 사이 체결은 15:40 보정이 메운다

---

## Changelog

- **2026-12-21**: 신규 — 수집기 조사에서 나온 국내 · 코인 쪽 나머지 결함
- 구현: `salt-server/src/market/application/SyncKrSupplement.ts` · `salt-server/src/market/application/SyncKrStock.ts` · `salt-server/src/market/application/SyncMarketData.ts` · `salt-server/src/market/application/RefreshTechnicalIndicators.ts` · `salt-server/src/market/infrastructure/KisRealtimeClient.ts` · `salt-server/src/market/application/__tests__/krSupplement.test.ts` · `salt-server/src/market/application/__tests__/refreshTechnicalIndicators.test.ts` · `salt-server/src/market/application/__tests__/syncKrFullDailyCandles.test.ts`
