---
id: FE-REQ-434
feature: F011
area: frontend
kind: UI
title: "투자 > 종목 상세 > 머리 > 종가만 있는 종목 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

실시간으로 받지 않는 국내 종목 상세 머리의 표시를 정의한다.

가격 옆에 며칠 종가인지 적고, 장 상태 줄에 실시간이라고 쓰지 않는다.

---

## Layout Explanation

### 데스크톱 머리

| 자리 | 문구 |
|---|---|
| 배지 | `12/18 종가` (중립 색) |
| 배지 설명 | `실시간으로 받지 않는 종목이라 마지막 거래일 종가를 보여요` |
| 장 상태(정규장) | `정규장 · 이 종목은 종가만 보여요` |
| 거래대금 | `—` |

### 휴대폰 머리

| 자리 | 문구 |
|---|---|
| 등락 줄 이름 | `12/18 종가 · 전일 대비` |

---

## Changelog

- **2026-12-21**: 신규 — 유니버스에서 빠진 종목이 몇 주 전 가격으로 보이던 것
- 구현: `salt-microFe/packages/core/src/market/krStock.ts` · `salt-microFe/packages/domain-invest/src/entities/market/model/krStockMessages.ts` · `salt-microFe/packages/domain-invest/src/entities/market/ui/KrStock/KrQuoteBadges.tsx` · `salt-microFe/packages/domain-invest/src/entities/market/ui/KrStock/KrSessionLine.tsx` · `salt-microFe/packages/domain-invest/src/entities/market/lib/krOverviewItem.ts` · `salt-microFe/packages/domain-invest/src/pages/investment-detail/ui/KrStockDetail.tsx` · `salt-microFe/packages/domain-invest/src/mobile/investment-detail/ui/DetailMobileHead.tsx` · `salt-microFe/packages/domain-invest/src/mobile/investment-detail/model/messages.ts`
