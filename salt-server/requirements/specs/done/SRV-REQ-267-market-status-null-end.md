---
id: SRV-REQ-267
feature: F016
area: backend
kind: FIX
title: "시장 > 시장 상태 > 끝나지 않은 조치 저장 기능 정의"
priority: high
labels: [기능 정의, 시장, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

끝 · 해제 시각이 아직 없는 VI 와 서킷브레이커를 저장하는 동작을 정의한다.

한 회차의 끝 시각이 전부 비어 있어도 저장한다.

---

## Feature Description

### 저장

| 상태 | 결과 |
|---|---|
| 해제 전 VI 만 있는 회차(장 시작 직후) | 저장 |
| 발동 중인 서킷브레이커(끝 없음) | 저장 — 끝은 나중 회차가 채운다 |

---

## Changelog

- **2026-12-21**: 신규 — 전부 null 인 시각 배열이 `integer[]` 로 묶여 저장이 거절되던 것(VI 는 거의 매일 09:01, 서킷브레이커는 발동 중 내내)
- 구현: `salt-server/src/market/infrastructure/PrismaKrMarketStatusStore.ts` · `salt-server/src/market/infrastructure/__tests__/nullableDateArrays.test.ts`
