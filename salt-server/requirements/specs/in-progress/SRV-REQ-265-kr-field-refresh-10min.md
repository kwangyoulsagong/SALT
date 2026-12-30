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

종목마다 10분에 한 번, 정해진 분에 받는다. 다른 묶음 호출이 몰리는 :x0 · :x3 · :x5 분에는 받지 않는다. 체결이 없는 마감 동시호가에는 전 종목을 둘로 나눠 번갈아 받는다. 현재가 회차는 지수 · VI 를 기다리지 않는다.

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

### 마감 동시호가(평상일 15:20 ~ 15:30)

| 항목 | 값 |
|---|---|
| 받는 종목 | 매분 유니버스의 절반 — 저장 시각이 가장 오래된 쪽부터, 시세가 없는 종목이 맨 앞 |
| 종목마다 간격 | 2분 — 화면 지연 표시 문턱 3분 안 |
| 실시간 여부 | 보지 않는다 — 체결이 없어 모든 종목이 같다 |
| 마감 | 회차 시작 40초 뒤엔 새로 시작하지 않는다 — 못 받은 종목은 다음 회차가 먼저 받는다 |
| 회차가 빠졌을 때 | 다음 회차가 남은 절반부터 받는다 |

### 매분 작업과 KIS 순서

| 작업 | 하는 일 | 같은 분에 줄을 서면 |
|---|---|---|
| `kr-quote-poll` | 현재가 → 보유 평가 (→ 시간외, 켰을 때만) | 맨 앞 |
| `kr-market-status` | 지수 → 서킷브레이커 추정 → VI | 현재가 뒤 |
| `kr-slotless-minute-bars`(10분) | 실시간 슬롯 밖 종목 5분봉 | 지수 · VI 뒤 |

- 두 매분 작업은 락이 따로다 — 한쪽이 1분을 넘겨도 다른 쪽 회차는 돈다.
- 수집 모니터 "VI · 시장 조치"의 생존 신호는 `kr-market-status` 실행 원장이다.

---

## Changelog

- **2026-12-18**: 5분 → 10분 · :x3 비움(SRV-REQ-257 의 5분 슬롯을 바꿈) — KIS 간격 1.2초(SRV-REQ-244) 뒤 장 마감 전 15시 현재가 회차 11번 건너뜀(전날 5)
- **2026-12-24**: 마감 동시호가 절반씩 — 체결이 없어 실시간 종목이 전부 매분 조회로 떨어져 54종목 회차가 67 ~ 99초, 거래일마다 15:23 · 25 · 27 · 29 건너뜀(12-23 15시 10번으로 문턱에 걸림)
- **2026-12-29**: 지수 · VI 를 현재가 회차에서 떼고 장중 5분봉을 그 뒤로 — 현재가를 다 받고도 5분봉 12건 뒤의 지수 · VI 를 기다려 :x0 회차가 1분을 넘김(12-28 15:21 건너뜀)
- 구현: `ops/collect-monitor/collectors.json` · `ops/collect-monitor/sql/k3.sql` · `ops/collect-monitor/src/words.mjs` · `salt-server/src/market/application/SyncKrMarketStatus.ts` · `salt-server/src/market/application/SyncKrStock.ts` · `salt-server/src/market/application/SyncKrSupplement.ts` · `salt-server/src/market/application/__tests__/krCollectionCatchUp.test.ts` · `salt-server/src/market/application/api/index.ts` · `salt-server/src/market/domain/KrStock.ts` · `salt-server/src/market/infrastructure/KisClient.ts` · `salt-server/src/market/infrastructure/__tests__/kisClient.test.ts` · `salt-server/src/workers/__tests__/krMinuteJobs.test.ts` · `salt-server/src/workers/kr-stock.worker.ts` · `salt-server/src/workers/krMinuteJobs.ts` · `salt-server/src/market/application/__tests__/pollKrStockQuotes.test.ts`
