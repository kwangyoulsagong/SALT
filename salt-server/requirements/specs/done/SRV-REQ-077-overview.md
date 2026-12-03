---
id: SRV-REQ-077
split_from: SRV-REQ-011
feature: F000
area: srv
kind: PERF
title: "투자 > 시장 개요 · 뉴스 목록 성능 유지 성능 정의"
priority: medium
labels: [성능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

시장 개요와 뉴스 조회가 지켜야 하는 성능 조건을 정의한다.

시장 개요는 한 번에 100개를 내려 주고, 뉴스 목록은 본문 없이 인덱스로 읽는다.

---

## Requirements

### 시장 개요

| 항목 | 요구 |
|---|---|
| 개수 | 기본과 최대 요청 `limit=100` 유지. 페이지 나누기로 바꾸지 않는다 |
| 인덱스 | `market_assets` 의 `isActive`, `tradeValue24h`, `change24h`, `currentPrice`, `priceUpdatedAt` 다섯 개 유지 |
| 읽기 | 화면에 필요한 열만 조회한다 |

---

### 뉴스

| 항목 | 요구 |
|---|---|
| 종목별 조회 | 종목 배열 인덱스를 탄다. 실행 계획에 전체 스캔 0 |
| 목록 | 본문 전문을 담지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-011 의 Changelog 에 대응표가 있다
