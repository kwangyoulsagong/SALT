---
id: BFF-REQ-156
feature: F011
area: bff
kind: API
title: "시장 > 국내 시세 > 종가만 있는 종목 API 연동"
priority: high
labels: [API 연동, 시장]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

받지 않는 국내 종목의 시세를 화면에 넘기는 계약을 정의한다.

`feed` 에 `daily_close` 가 생기고, 그때 `tradeValue` 는 `null` 이다.

---

## API Specs

| 필드 | 값 |
|---|---|
| `feed` | `realtime` · `poll_1m` · `stale` · `daily_close` |
| `tradeValue` | 원 정수, `daily_close` 면 `null` |

---

## API Integration

- 서버 값을 그대로 넘긴다. 0 으로 채우지 않는다

---

## Changelog

- **2026-12-21**: 신규 — 유니버스에서 빠진 종목이 몇 주 전 가격으로 보이던 것
- 구현: `bff/src/services/kr-stock.viewmodel.ts`
