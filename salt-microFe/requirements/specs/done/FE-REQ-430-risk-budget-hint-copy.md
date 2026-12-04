---
id: FE-REQ-430
feature: F010
area: frontend
kind: FIX
title: "투자 > 코치 리포트 > 내 기준 폼 > 입력 항목 · 안내 문구 UI 정의"
priority: low
labels: [UI 정의, 투자]
created: 2026-12-03
---

## Summary

코치 리포트의 내 기준 폼에서 목표 비중을 말하는 안내 두 곳을 고치고, 화면 어디에도 반영되지 않는 투자금 입력을 뺀다.

목표 비중 패널은 화면에서 빠졌는데 폼 안내가 아직 목표 비중을 말하고, 투자금은 그 목표 비중 계산만 써서 적어도 바뀌는 화면이 없다.

---

## Layout Explanation

### 입력 항목

월 허용 손실, 1회 최대 손실, 한 종목 상한, 목표 변동성(연) 네 칸을 이 순서로 둔다. 투자금(현금 포함) 칸은 두지 않는다.

- 투자금 칸이 없어도 이미 저장된 투자금은 지우지 않는다. 폼은 투자금을 보내지 않는다.

### 안내 문구

| 위치 | 문구 |
|---|---|
| 폼 머리(기준이 하나도 없을 때) | `기준을 정하면 게이지와 거래 크기 계산이 내 기준으로 보여요. 전부 선택이에요` |
| 목표 변동성 아래 두 번째 안내 | `목표 변동성은 거래 크기 계산이 써요` |

- 첫 번째 안내(`% 는 총자산 대비예요. 원 환산은 서버가 지금 평가금으로 해요 · 목표 변동성 15%(기본값)`)는 그대로다.
- 게이지와 거래 크기 계산은 지금 평가금을 쓰고, 목표 변동성은 거래 크기 계산만 쓴다.

---

## Changelog

- **2026-12-04**: 투자금 칸을 빼고 투자금 아래 안내를 목표 변동성 안내로 바꿨다. 처음 적은 `투자금 · 목표 변동성은 게이지와 거래 크기 계산이 써요` 는 서버와 맞지 않았다 — 투자금을 쓰는 곳은 화면에서 빠진 목표 비중 계산뿐이다
- 구현: `salt-microFe/packages/domain-invest/src/features/set-risk-budget/ui/RiskBudgetForm.tsx` · `salt-microFe/packages/domain-invest/src/features/set-risk-budget/model/messages.ts` · `salt-microFe/packages/domain-invest/src/features/set-risk-budget/lib/budgetInput.ts`(투자금 변환 함수 삭제) · `salt-microFe/packages/domain-invest/src/widgets/coach-console/ui/CoachReport.css.ts`(투자금 칸으로 가던 링크 스타일, 쓰는 곳 없음 삭제)
- **2026-12-03**: 새로 씀. 스펙 재작성 중 코드와 대조해 확인한 빈 곳
  - 관련 문서: `FE-REQ-042` · `FE-REQ-064`
