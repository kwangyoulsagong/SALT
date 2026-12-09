---
id: SRV-REQ-258
feature: F000
area: server
kind: FIX
title: "시세 > 코인 시세 갱신 > 거래소가 내린 종목 건너뛰기 기능 정의"
priority: high
labels: [기능 정의, 시세, 결함, 외부 연동]
created: 2026-12-09
---

## Summary

코인 시세 갱신이 거래소가 내린 종목 하나 때문에 멈추지 않게, 여러 종목 티커 요청에서 모르는 종목을 어떻게 다루는지 정의한다.

거래소가 404 로 답하면 상장 목록에 없는 종목을 빼고 한 번 더 부른다. 답하지 않은 종목이 있으면 그 회차 끝에 상장 목록을 다시 맞춘다.

---

## Background

- 12-09 14:02 KST 업비트가 CPOOL 을 내렸다. `market_assets` 엔 활성으로 남았다 — 상장 목록 동기화(`market-sync`)는 6시간마다(`0 */6`)라 다음은 18:00
- 업비트 `/ticker` 는 요청에 모르는 종목이 하나만 섞여도 묶음 전체를 404 로 답한다. `market-price-update`(매분 · 100개씩)가 CPOOL 이 든 첫 묶음에서 던져 **활성 코인 305개 전부의 시세가 14:02 에 멈췄다**(15:33 까지 실패 91회)
- 받는 곳: 코인 판단 · 시나리오 · 매매 전 점검 · 목표 비중의 가격 신선도(30분 넘으면 `stale_inputs` · 비중 계산 제외), 판단 원장 관측 시각, 시장 목록 읽기 경로의 오래된 시세 다시 받기(같은 `/ticker` — 같은 404 로 조용히 실패)

---

## 범위 · 결정

| 대안 | 판단 |
|---|---|
| 상장 목록 동기화를 더 자주(매분 · 10분) | 버림 — 300행 upsert 를 늘 돌린다. 상장 폐지는 드물다 |
| 404 면 묶음을 종목 하나씩 다시 부르기 | 버림 — 100건 요청 · 한도(초당 5)로 20초 |
| **404 면 상장 목록(1건)으로 모르는 종목을 빼고 한 번 더** · 답 없는 종목이 있으면 회차 끝에 상장 목록 동기화 | 채택 — 추가 호출 2 ~ 3건 · 다음 회차부턴 그 종목이 비활성이라 404 가 없다 |

- 어댑터(`UpbitClient.currentPrices`)에서 가린다 — 시세 갱신 워커와 읽기 경로 두 소비처가 같이 풀린다
- 상장 목록 동기화가 빈 목록을 받으면 상장 폐지 반영을 하지 않고 실패한다(빈 목록이면 활성 전부가 비활성으로 찍힌다 — 이번에 부르는 곳이 늘어서)
- 단건 조회(`currentPrice` — 모르는 종목은 404 `MARKET_SYMBOL_NOT_FOUND`) · BFF · 화면 · DB 스키마 무변경

---

## Requirements

- FR-1: 여러 종목 티커가 404 면 상장 목록을 한 번 받아 목록에 없는 종목을 빼고 다시 부른다. 모르는 종목이 없으면(404 의 다른 이유) 원래 오류로 실패한다. 전부 모르는 종목이면 빈 목록
- FR-2: 404 가 아닌 실패(429 · 5xx · 응답 없음)는 상장 목록을 받지 않고 그대로 실패한다. 상장 목록 받기가 실패하면 그 오류로 실패한다(시세를 비워 성공으로 두지 않는다)
- FR-3: 시세 갱신 회차는 거래소가 답하지 않은 종목이 있으면 나머지 시세를 반영하고 회차 끝에 상장 목록 동기화를 한 번 부른다 — 30분(`RELIST_COOLDOWN_MS`)에 한 번까지
- FR-4: 상장 목록 동기화는 거래소 목록이 비면 상장 폐지를 반영하지 않고 실패한다

## Acceptance Criteria

- 모르는 종목이 섞인 묶음에서 나머지 종목 시세가 반영된다(시험 · 실데이터: 활성 305 · CPOOL — 브랜치 304 반영 · main 0 반영하고 실패)
- 404 의 다른 이유 · 404 가 아닌 실패 · 목록 받기 실패는 실패로 남는다(시험)
- 계속 빠지는 종목이 매분 동기화를 부르지 않는다(시험 — 30분)
- 빈 상장 목록이 아무것도 비활성으로 찍지 않는다(시험)
- 머지 · 재기동 뒤 `market-price-update` 실패 0 · 활성 코인 `price_updated_at` 1분 안 · CPOOL 비활성

---

## Out of Scope

- BFF 실시간 소켓 구독 — 업비트 소켓은 모르는 종목을 무시한다(12-09 BFF 소켓 · 워커 로그 404 0)
- 원인 미확인 시험 1회 실패(전체 2,249 중 1 · 이어서 3회 0) — 이 변경과 무관한 시각 의존 시험으로 보이나 이름을 못 잡음

---

## Changelog

- **2026-12-09**: 새로 씀 · 구현 · done — SRV-REQ-256 머지 뒤 실측에서 찾음(14:03 ~ 매분 404)
- 구현: `salt-server/src/market/infrastructure/UpbitClient.ts` · `salt-server/src/market/application/SyncMarketData.ts` · `salt-server/src/market/application/api/index.ts` · `salt-server/src/market/infrastructure/__tests__/upbitTickersSkippingUnknown.test.ts` · `salt-server/src/market/application/__tests__/updateAllMarketPrices.test.ts`
  - 검증: `salt-server/requirements/reports/checklists/SRV-REQ-258.md`
