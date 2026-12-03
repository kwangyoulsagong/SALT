---
id: BFF-REQ-149
feature: F000
area: bff
kind: FIX
title: "투자 > 보유 요약 > 총액을 못 구했을 때 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-12-03
revised: 2026-12-03
---

## Summary

보유 요약의 총액(`totalKrw`)을 구하지 못했을 때의 응답을 정의한다.

서버 값이 없으면 `0원`이 아니라 `null`을 보내고, 화면은 금액 자리에 `-`를 보여 준다.

---

## Feature Description

### 총액

| 상태 | `totalKrw` | 화면 |
|---|---|---|
| 서버가 총액을 줌 | 서버 값 그대로 | 금액 |
| 보유 종목이 없고 서버가 `0`을 줌 | `0` | `0원` |
| 서버 응답에 총액이 없음 | `null` | `-` |

- BFF는 종목별 평가 금액을 더해 총액을 만들지 않는다.
- `totalKrw`를 쓰는 화면은 모두 `null`을 처리한다.

---

## Changelog

- **2026-12-03**: 구현하고 done 으로 옮김. 보유 요약과 홈 투자 카드, 투자 화면의 합계가 `null`을 받는다
  - 구현: `portfolio.viewmodel.ts`는 서버 값이 수가 아니면 `null`, `home-card.viewmodel.ts`는 `totalMissing`(`-`), 프론트 `InvestmentSummary.tsx`는 `null`이면 굴리는 숫자 대신 `-`
  - 검증 `bff/requirements/reports/checklists/BFF-REQ-149.md`, 회고 `bff/requirements/reports/retrospects/BFF-REQ-149.md`
- **2026-12-03**: 번호를 바꿈. 처음 매긴 `BFF-REQ-147`은 이미 다른 스펙이 쓰고 있었다
- **2026-12-03**: 새로 씀. 스펙 재작성 중 코드와 대조해 확인한 빈 곳
  - 관련 문서: `BFF-REQ-008` · `FE-REQ-069`
