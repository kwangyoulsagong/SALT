---
id: SRV-REQ-266
feature: F011
area: backend
kind: FIX
title: "시장 > 국내 전 종목 일봉 > 받는 순서 기능 정의"
priority: high
labels: [기능 정의, 시장, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

전 종목 일봉 회차가 어떤 종목을 어떤 순서로 받는지 정의한다.

가장 오래 밀린 종목부터 받고, 마지막 거래일까지 있는 종목은 받지 않는다. 회차가 끊겨도 늘 같은 종목이 남지 않는다.

---

## Feature Description

### 증분

| 항목 | 동작 |
|---|---|
| 대상 | 마지막 봉이 마지막 거래일보다 앞인 종목 |
| 마지막 거래일 | 개장일 시세 창이 끝난 뒤면 오늘, 그 밖(자정 뒤 · 장중 · 휴장)은 지난 개장일 |
| 순서 | 마지막 봉이 오래된 종목부터, 같으면 코드 순 |

### 건너뛴 회차

| 까닭 | 원장 기록 |
|---|---|
| 앞 회차가 돎 | `이전 회차가 아직 돈다 — 건너뜀` + 남은 종목 수 |
| 시세 창 | `시세 창이라 쉼 — 건너뜀` + 남은 종목 수 |

---

## Changelog

- **2026-12-21**: 신규 — 코드 순서라 회차가 끊길 때마다 뒤쪽 코드가 남아 182종목이 12-16 에 멈춤
- 구현: `salt-server/src/market/application/SyncKrStock.ts` · `salt-server/src/market/domain/KrStock.ts` · `salt-server/src/market/application/__tests__/syncKrFullDailyCandles.test.ts` · `salt-server/src/market/domain/__tests__/krBackfillWindow.test.ts`
