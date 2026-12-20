---
id: SRV-REQ-265
feature: F011
area: backend
kind: FIX
title: "시장 > 국내 현재가 폴링 > 실시간 종목 칸 채우기 주기 기능 정의"
priority: high
labels: [기능 정의, 시장, 결함]
created: 2026-12-18
status: in-progress
source: requirements/specs/in-progress/monitor-all-green-slice.md
---

## Summary

정규장 현재가 1분 폴링이 실시간 체결이 들어오는 종목의 나머지 칸(상하한 · PER 등)을 언제 받는지 정의한다.

종목마다 10분에 한 번, 정해진 분에 받는다. 다른 묶음 호출이 몰리는 :x0 · :x3 · :x5 분에는 받지 않는다.

---

## Feature Description

### 칸 채우기 분

| 항목 | 값 |
|---|---|
| 주기 | 10분 |
| 받는 분 | :x1 · :x2 · :x4 · :x6 · :x7 · :x8 · :x9 — 종목 코드로 정해진 한 분 |
| 비우는 분 | :x0 · :x5(5분봉) · :x3(프로그램 매매 유니버스 묶음) |
| 마감 | 회차 시작 35초 뒤엔 새로 시작하지 않고 다음 회차로 넘긴다 |
| 실시간 없는 종목 | 매분 현재가 |

---

## Changelog

- **2026-12-18**: 5분 → 10분 · :x3 비움(SRV-REQ-257 의 5분 슬롯을 바꿈) — KIS 간격 1.2초(SRV-REQ-244) 뒤 장 마감 전 15시 현재가 회차 11번 건너뜀(전날 5)
- 구현: `salt-server/src/market/application/SyncKrStock.ts` · `salt-server/src/market/application/__tests__/pollKrStockQuotes.test.ts`
