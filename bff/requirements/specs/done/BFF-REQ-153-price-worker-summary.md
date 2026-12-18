---
id: BFF-REQ-153
feature: F000
area: bff
kind: worker
title: "BFF > 시세 워커 > 10분 요약 기능 정의"
priority: medium
labels: [기능 정의, 운영]
created: 2026-12-18
status: done (2026-12-18 — 운영 워커 요약 · 실패 갈래 실측)
source: requirements/specs/in-progress/OPS-008-monitor-clean-on-sleep.md
---

## Summary

시세 워커가 10분마다 남기는 요약 한 줄을 정의한다.

수집 모니터는 이 줄로 워커가 살아 있고 시세를 반영하는지 안다. 실패 줄만 있던 때는 "실패 없음"과 "워커가 멈춤"을 가를 수 없었다.

---

## Feature Description

### 요약 줄

| 항목 | 값 |
|---|---|
| 주기 | 10분 |
| 수준 | info |
| 문구 | `📊 BFF 시세 10분: 반영 120 · 관심 실패 1 · 보유 실패 0 · 구독 104 · 캐시 101 · 마지막 시세 3초 전` |
| 반영 | 서버에 시세 묶음을 보낸 횟수 |
| 관심 · 보유 실패 | 그 묶음 중 서버가 거절 · 응답 없음인 횟수 |
| 마지막 시세 | 업비트 시세를 마지막으로 받은 뒤 지난 초. 아직 없으면 `-` |
| 셈 | 줄을 남긴 뒤 0 부터 다시 |

- 문구 모양을 바꾸면 수집 모니터 W1 파서도 같이 바꾼다(OPS-008)

---

## Changelog

- **2026-12-18**: 신규
- 구현: `bff/src/workers/price-summary.ts` · `bff/src/workers/price-updater.worker.ts` · `bff/src/services/upbit-ws.service.ts` · `bff/src/workers/__tests__/price-summary.test.ts`
