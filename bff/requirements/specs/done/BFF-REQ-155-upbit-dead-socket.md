---
id: BFF-REQ-155
feature: F000
area: bff
kind: FIX
title: "BFF > 업비트 시세 > 조용히 죽은 소켓 기능 정의"
priority: high
labels: [기능 정의, 운영, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

업비트 소켓이 끊긴 신호 없이 멈췄을 때의 동작을 정의한다.

60초 동안 아무것도 오지 않으면 끊고 다시 붙고, 60초 넘게 묵은 가격은 서버에 보내지 않는다.

---

## Feature Description

### 소켓

| 항목 | 값 |
|---|---|
| 핑 | 20초마다 |
| 무응답 | 시세 · 퐁이 60초 없으면 끊고 5초 뒤 다시 붙는다 |
| 옛 소켓의 늦은 끊김 | 무시 |

### 서버 반영

| 마지막 시세 | 동작 |
|---|---|
| 60초 안 | 5초마다 보낸다 |
| 그보다 묵음 | 보내지 않는다 — 요약에 `반영 0` |

---

## Changelog

- **2026-12-21**: 신규 — 12-18 16:11 ~ 12-20 11:13 43시간 묵은 가격을 계속 반영. 깨어 있던 40분에도 낫지 않음
- 구현: `bff/src/services/upbit-ws.service.ts` · `bff/src/services/__tests__/upbit-ws.service.test.ts` · `bff/src/workers/price-updater.worker.ts` · `bff/src/workers/price-summary.ts` · `bff/src/workers/__tests__/price-summary.test.ts`
