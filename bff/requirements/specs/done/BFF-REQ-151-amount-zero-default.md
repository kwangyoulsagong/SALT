---
id: BFF-REQ-151
feature: F000
area: bff
kind: FIX
title: "BFF > 공통 > 금액 기본값 0 정리 기능 정의"
priority: low
labels: [기능 정의, 공통]
created: 2026-12-03
---

## Summary

서버가 금액을 주지 않을 때 BFF가 `0`으로 채우는 8곳을 정리한다.

모르는 금액은 `null`로 내려주고 화면은 금액 자리에 `-`를 그린다(BFF-REQ-149와 같은 원칙). 0이 실제로 맞는 값이면 그 이유를 적고 둔다.

---

## Feature Description

### 대상

| 화면 응답 | 값 | 지금 |
|---|---|---|
| 주간 적립 계획 | 연속 기록의 누적 금액 | 없으면 `0` |
| 적립 설정 | 한 번에 넣을 수 있는 최소 · 최대 · 단위 금액 | 없으면 `0` |
| 월 요약 | 이번 달 실행 금액 · 계획 금액 | 없으면 `0` |
| 주간 계획 완료 | 누적 금액 | 없으면 `0` |
| 행동 거울 결과 묶음 | 순손익 | 묶음이 없거나 값이 없으면 `0` |

### 정리 기준

| 경우 | 결과 |
|---|---|
| 서버가 값을 주지 않음 | `null`, 화면은 `-` |
| 서버가 `0`을 줌 | `0`, 화면은 `0원` |
| 묶음에 거래가 0건이라 순손익이 정의상 0 | `0`을 두고 그 이유를 적는다 |

- 적립 설정의 최소 · 최대 · 단위 금액이 없으면 입력을 막고 안내한다. `0`으로 두면 아무 금액이나 통과한다.
- 응답 모양이 숫자에서 숫자 또는 `null`로 바뀌므로 화면 쪽 공용 타입과 표시를 같이 고친다.
- 고친 자리는 린트 예외 주석을 지운다(BFF-REQ-150). 남은 예외 주석은 린트가 실패로 센다.

---

## Changelog

- **2026-12-03**: 행동 거울 시간대 · 요일 줄을 코인 · 국내 실화면으로 확인하다 `—원`이 나오는 것을 찾아 고쳤다. 순손익이 없으면 `—`만 그리고 단위를 붙이지 않는다. 적립 · 행동 거울 문구 단위 테스트를 더했다
- 구현: 문구 `salt-microFe/packages/domain-invest/src/entities/coach/model/mirrorMessages.ts`, 테스트 `salt-microFe/packages/domain-invest/src/entities/plan/model/amountMissing.test.ts` · `salt-microFe/packages/domain-invest/src/entities/coach/model/amountMissing.test.ts`
- **2026-12-03**: 구현 · done. 고친 자리의 린트 예외 주석 8개는 모두 지웠다. 검증 `bff/requirements/reports/checklists/BFF-REQ-151.md`
- 구현: BFF `bff/src/services/plan.viewmodel.ts` · `bff/src/services/behavior-mirror.viewmodel.ts`, 테스트 `bff/src/services/__tests__/plan.viewmodel.test.ts` · `bff/src/services/__tests__/app-behavior-mirror.test.ts`
- 구현: 화면 `salt-microFe/packages/core/src/plan/plan.ts` · `salt-microFe/packages/core/src/coach/behaviorMirror.ts` · `salt-microFe/packages/domain-invest/src/entities/plan/lib/format.ts` · `salt-microFe/packages/domain-invest/src/entities/plan/model/messages.ts` · `salt-microFe/packages/domain-invest/src/entities/plan/ui/PlanFacts.tsx` · `salt-microFe/packages/domain-invest/src/features/edit-plan-settings/model/messages.ts` · `salt-microFe/packages/domain-invest/src/features/edit-plan-settings/ui/PlanSettingsForm.tsx` · `salt-microFe/packages/domain-invest/src/entities/coach/ui/MirrorLines.tsx`
- **2026-12-03**: 새로 씀. BFF-REQ-150 린트가 찾은 금액 기본값 `0` 8곳
- 구현 대상: `bff/src/services/plan.viewmodel.ts` 7 · `behavior-mirror.viewmodel.ts` 1. 화면 소비처 `@repo/core` `plan/plan.ts` · `coach/behaviorMirror.ts`, `domain-invest` 적립 계획 · 행동 거울 화면
