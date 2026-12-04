---
id: FE-REQ-431
feature: F004
area: frontend
kind: UI
title: "투자 > 종목 상세 > 판단 피드백 UI 정의"
priority: medium
labels: [UI 정의, 투자]
created: 2026-12-03
revised: 2026-12-04
---

## Summary

종목 판단 아래에 두는 피드백 버튼의 UI를 정의한다.

종목 상세 패널의 `지금의 판단` 줄 맨 아래에 `도움됐어요` · `아니에요` 두 버튼을 둔다. `도움됐어요`는 누르면 바로 보내고, `아니에요`는 이유 칩을 펼치며 이유를 고르면 보낸다. 이유 목록과 문구는 서버가 준다(BFF-REQ-152). 코인과 국내 주식, 데스크톱과 휴대폰이 같다.

---

## Layout Explanation

### 피드백 묶음

| Property | Value |
|---|---|
| 위치 | `지금의 판단` 줄 맨 아래, 위 문장과 `space.sm` 띄움 |
| Direction | Vertical |
| Gap | `space.sm` |

#### 버튼 줄

| Property | Value |
|---|---|
| Direction | Horizontal, 좁으면 줄바꿈 |
| Gap | `space.sm` |
| 버튼 | `도움됐어요`, `아니에요` — 작은 칩 |

#### 이유 칩

| Property | Value |
|---|---|
| 표시 | `아니에요`를 누른 뒤. 다시 누르면 접힌다 |
| 항목 | 서버가 준 이유 그대로, 받은 순서대로 — 지금은 `예상과 반대로 움직였어요` · `근거가 부족해요` · `무슨 말인지 어려워요` · `정보가 늦어요` |
| Direction | Horizontal, 좁으면 줄바꿈 |
| Gap | `space.sm` |

### 상태

| 상태 | 표시 |
|---|---|
| 처음 | 두 버튼 모두 선택 안 된 모양 |
| `아니에요` 펼침 | `아니에요`가 선택 모양, 아래에 이유 칩 |
| 이유 불러오는 중 | 이유 칩 자리에 한 줄 스켈레톤 |
| 이유 불러오기 실패 | `이유를 불러오지 못했어요` |
| 보내는 중 | 모든 버튼과 칩 비활성, 고른 것은 선택 모양 |
| 보냄 | 고른 버튼(과 이유 칩)을 선택 모양으로, 모두 비활성, `의견을 남겼어요` |
| 실패 | `의견을 남기지 못했어요`, 버튼과 칩을 다시 누를 수 있음 |
| 기간 탭을 바꿔 판단 관점이 바뀜 | 처음 상태로 |
| 판단을 불러오지 못함 | 줄을 그리지 않음 |
| 로그인 안 함 | 줄을 그리지 않음(패널이 로그인 안내로 바뀜) |

---

## Changelog

- **2026-12-04**: 구현 · done. 이유 목록을 서버가 주도록 저장 API 를 넓혔다(SRV-REQ-250 · BFF-REQ-152). `아니에요`는 바로 보내지 않고 이유를 골라야 보낸다 — 의견 하나가 기록 하나다. 이유 불러오는 중 · 실패, 기간 탭 전환, 판단을 불러오지 못함 상태를 더했다. 검증 `salt-microFe/requirements/reports/checklists/FE-REQ-431.md`
- 구현: 웹 `salt-microFe/packages/domain-invest/src/features/rate-recommendation/index.ts` · `salt-microFe/packages/domain-invest/src/features/rate-recommendation/api/index.ts` · `salt-microFe/packages/domain-invest/src/features/rate-recommendation/api/rateRecommendationApi.ts` · `salt-microFe/packages/domain-invest/src/features/rate-recommendation/api/useRateRecommendation.ts` · `salt-microFe/packages/domain-invest/src/features/rate-recommendation/model/index.ts` · `salt-microFe/packages/domain-invest/src/features/rate-recommendation/model/messages.ts` · `salt-microFe/packages/domain-invest/src/features/rate-recommendation/ui/index.ts` · `salt-microFe/packages/domain-invest/src/features/rate-recommendation/ui/JudgmentFeedback.tsx` · `salt-microFe/packages/domain-invest/src/features/rate-recommendation/ui/judgmentFeedback.css.ts` · `salt-microFe/packages/domain-invest/src/entities/coach/api/endpoints.ts` · `salt-microFe/packages/domain-invest/src/entities/coach/api/queryKeys.ts` · `salt-microFe/packages/domain-invest/src/entities/coach/ui/ScenarioPanel/JudgmentRow.tsx` · `salt-microFe/packages/domain-invest/src/widgets/scenario-panel/ui/ScenarioPanel.tsx` · `salt-microFe/packages/core/src/coach/judgmentFeedback.ts` · `salt-microFe/packages/core/src/coach/index.ts`
- **2026-12-03**: 번호를 바꿈. 처음 매긴 `FE-REQ-427`은 이미 다른 스펙이 쓰고 있었다
- **2026-12-03**: 새로 씀. 스펙 재작성 중 코드와 대조해 확인한 빈 곳
  - 관련 문서: `FE-REQ-027` · `FE-REQ-028` · `SRV-REQ-025`
