---
id: SRV-REQ-251
feature: F010
area: srv
kind: FIX
title: "시장 > 대형 체결 > 판단 재료 신선도 기능 정의"
priority: medium
labels: [기능 정의, 투자]
created: 2026-12-04
---

## Summary

대형 체결을 코치 판단 재료로 쓸 때 얼마나 오래된 체결까지 쓰는지 정의한다.

지금은 종목마다 가장 최근 대형 체결 20건을 나이와 상관없이 읽는다. 대형 체결은 그런 거래가 난 종목만 쌓여서, 거래가 드문 종목은 몇 주 전 체결 하나가 오늘 판단의 재료가 된다. 2026-12-03 판단 원장의 한 줄은 최신 체결이 11-26 이었고, 12-04 원장 34종목 중 14종목이 하루 안 체결 없이 묵은 체결만 들고 있었다. 하루보다 오래된 체결은 재료로 쓰지 않고, 남는 것이 없으면 빠진 재료로 둔다. 심리 재료가 오래된 값을 빼는 것(`SRV-REQ-069`)과 같은 모양이다.

---

## Feature Description

### 신선도

| 항목 | 동작 |
|---|---|
| 기준 시각 | 체결 시각, 없으면 감지 시각 |
| 최대 나이 | 24시간. 설정 `WHALE_MAX_AGE_HOURS`(1~168) |
| 표본 | 최대 나이 안의 체결 중 최근 20건(종목마다). 개수 규칙은 그대로 |
| 남는 체결이 없음 | 빠진 재료 `whale_flow`. 대형 체결 합계는 0, 건수 0 |
| 쓰는 곳 | 종목 판단 · 판단 원장 재료 · 코치 맥락(저장 추천) — 셋 다 같은 읽기 하나 |

- 24시간은 단타 관찰 기간이고, 규칙 IC 사전등록(`rule-ic@1`)이 대리로 잰 창(직전 1일)과 같다.
- 지금 판단 규칙(`mode-decision@2`)은 대형 체결 가중이 0 이라 점수는 그대로다. 빠진 재료가 셋 이상이면 붙는 감점 규칙은 바꾸지 않는다.

---

## Changelog

- **2026-12-04**: 새로 씀 · 구현 · done. 규칙 IC 라이브 측정(`FC-REQ-061`)이 원장을 읽다가 찾았다. 검증 `salt-server/requirements/reports/checklists/SRV-REQ-251.md`
- 구현: 서버 `salt-server/src/market/domain/SmartMoney.ts`(`whaleFreshSince`) · `salt-server/src/market/domain/ports.ts` · `salt-server/src/market/infrastructure/PrismaWhaleTransactionRepository.ts` · `salt-server/src/market/application/api/index.ts` · `salt-server/src/shared/config/env.ts` · `salt-server/src/composition.ts`, 테스트 `salt-server/src/market/application/__tests__/market.test.ts` · `salt-server/src/market/application/__tests__/refreshCryptoSentiments.test.ts`
  - 관련 문서: 루트 `requirements/specs/done/F010-whale-freshness-slice.md`
