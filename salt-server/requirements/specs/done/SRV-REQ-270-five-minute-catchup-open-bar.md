---
id: SRV-REQ-270
feature: F000
area: backend
kind: FIX
title: "시장 > 코인 5분봉 따라잡기 > 만들다 만 봉 기능 정의"
priority: high
labels: [기능 정의, 시장, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

오래 잔 뒤 5분봉을 따라잡을 때 어디서부터 받는지 정의한다.

마지막으로 물은 시각에 만들어지던 봉부터 다시 받는다.

---

## Feature Description

### 시작 위치

| 상태 | 시작 |
|---|---|
| 위치 있음 | 그 시각이 든 5분봉의 시작 |
| 위치 없음 · 30일보다 앞 | 30일 전 |

---

## Changelog

- **2026-12-21**: 신규 — 16시간 40분보다 길게 자면 반쯤 만들어진 봉이 그대로 남음
- 구현: `salt-server/src/market/domain/policy/priceCatchUp.ts` · `salt-server/src/market/application/__tests__/catchUpPriceHistory.test.ts`
