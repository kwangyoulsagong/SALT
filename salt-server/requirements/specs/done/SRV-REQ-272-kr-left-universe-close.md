---
id: SRV-REQ-272
feature: F011
area: backend
kind: FIX
title: "시장 > 국내 시세 > 받지 않는 종목의 가격 기능 정의"
priority: high
labels: [기능 정의, 시장, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

시총 상위 · 관심 · 보유에서 빠져 현재가를 받지 않는 국내 종목의 가격을 정의한다.

마지막으로 받은 현재가보다 새 일봉이 있으면 그 종가를 쓰고, 일봉으로 알 수 없는 값은 비운다.

---

## Feature Description

### 값

| 칸 | 값 |
|---|---|
| 가격 · 시가 · 고가 · 저가 · 거래량 | 마지막 일봉 |
| 전일 대비 | 그 앞 일봉 종가 대비 |
| 시가총액 | 저장된 값을 가격 비율로 |
| PER · PBR | 종가 ÷ EPS · BPS (적자면 비움) |
| 거래대금 · 상하한 · 52주 · 외국인 · 마지막 체결 | 비움 |
| 시각 | 그 거래일 15:30 |
| `feed` | `daily_close` |

### 쓰는 곳

- 검색 · 상세 · 관심 추가 · 관심 목록 · 보유 이름표 · 코치와 보유 평가가 읽는 시세 · 관련 종목 · 왜 움직였나
- 20시간 안에 받은 종목은 일봉을 읽지 않는다

### 왜 움직였나

- 지난 종가의 등락에서 다른 날 지수 · 업종 등락을 빼지 않는다

### 소식의 관련 종목

- 멈춘 종목은 등락률을 비운다

---

## Changelog

- **2026-12-21**: 신규 — 유니버스에서 빠진 종목이 몇 주 전 가격으로 보이던 것
- 구현: `salt-server/src/market/domain/KrStock.ts` · `salt-server/src/market/application/lib/latestKrQuotes.ts` · `salt-server/src/market/application/SearchAssets.ts` · `salt-server/src/market/application/SearchExtras.ts` · `salt-server/src/market/application/GetWhyMoved.ts` · `salt-server/src/market/application/ManageWatchlist.ts` · `salt-server/src/market/application/ReadKrStock.ts` · `salt-server/src/market/application/api/index.ts` · `salt-server/src/market/infrastructure/PrismaKrMoveSourceStore.ts` · `salt-server/src/market/presentation/krStock.routes.ts` · `salt-server/src/market/domain/__tests__/quoteFromDailyBar.test.ts` · `salt-server/src/market/application/__tests__/latestKrQuotes.test.ts` · `salt-server/src/market/application/__tests__/searchAssets.test.ts` · `salt-server/src/market/application/__tests__/searchExtras.test.ts` · `salt-server/src/market/application/__tests__/whyMoved.test.ts` · `salt-server/src/market/application/__tests__/krStockList.test.ts` · `salt-server/src/market/application/__tests__/watchlistAddRace.test.ts`
