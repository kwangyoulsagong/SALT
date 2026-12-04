---
id: SRV-REQ-250
feature: F004
area: server
kind: API
title: "투자 > 종목 판단 > 피드백 저장 · 이유 목록 API 정의"
priority: medium
labels: [API 정의, 투자]
created: 2026-12-04
---

## Summary

종목 판단 피드백(도움됐어요 · 아니에요 + 이유)을 저장하고, 아니라고 할 때 고를 이유 목록을 주는 API를 정의한다.

기존 코치 피드백 저장에 `verdict` 와 `reason` 을 더하고, 이유 목록은 서버가 정한 순서 · 문구로 내준다. 화면은 받은 목록을 그대로 그린다(FE-REQ-431).

---

## API Specs

### GET /api/ai-coach/feedback/reasons

- 아니에요를 고른 뒤 보여 줄 이유. 사람마다 같다. 로그인이 필요하다.

```json
{
  "success": true,
  "data": {
    "reasons": [
      { "code": "wrong_direction", "label": "예상과 반대로 움직였어요" },
      { "code": "weak_basis", "label": "근거가 부족해요" },
      { "code": "hard_to_understand", "label": "무슨 말인지 어려워요" },
      { "code": "outdated", "label": "정보가 늦어요" }
    ]
  }
}
```

| 필드 | 설명 |
|---|---|
| `code` | 저장 때 `reason` 으로 보내는 값 |
| `label` | 화면에 그대로 보이는 문구 |

### POST /api/ai-coach/feedback

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 1~20자 |
| `mode` | string | 예 | `scalp` · `long_term` |
| `verdict` | string | `action` 이 없으면 예 | `helpful` · `not_helpful` |
| `reason` | string | 아니오 | 이유 목록의 `code`. `verdict` 가 `not_helpful` 일 때만 받는다 |
| `action` | string | `verdict` 가 없으면 예 | `followed` · `ignored` · `saved` · `dismissed` |
| `outcome` | string | 아니오 | `unknown`(기본) · `profit` · `loss` · `breakeven` |
| `insightId` | string | 아니오 | |
| `note` | string | 아니오 | 500자까지 |

- 성공 `201`. 기록은 덮어쓰지 않고 쌓는다 — 같은 사람이 같은 판단에 두 번 보내면 두 건이다.

### Error

| 코드 | 경우 |
|---|---|
| 400 | `verdict` 와 `action` 이 둘 다 없음, 목록에 없는 `reason`, `helpful` 이나 `action` 에 붙은 `reason` |
| 401 | 로그인 안 함 |

---

## API Integration

### 1. 저장 내용

- 기록에 `verdict` 와 `reason` 이 같이 남고, 없는 값은 비어 있다. 예전처럼 `action` 만 보낸 기록도 그대로 받는다.

### 2. 검증

- 허용 · 거절 경계와 이유 목록의 모든 코드가 저장 경로를 지나는지를 테스트가 본다.

---

## Changelog

- **2026-12-04**: 새로 씀 · 구현 · done. 화면 스펙이 "서버가 받는 이유 코드만큼"이라 했는데 이유 코드가 없었다. 계약을 넓히는 쪽으로 정했다. 검증 `salt-server/requirements/reports/checklists/SRV-REQ-250.md`
- 구현: 서버 `salt-server/src/coach/domain/policy/judgmentFeedback.ts` · `salt-server/src/coach/domain/policy/index.ts` · `salt-server/src/coach/presentation/dto/coach.dto.ts` · `salt-server/src/coach/application/RecordCoachFeedback.ts` · `salt-server/src/coach/presentation/aiCoach.controller.ts` · `salt-server/src/coach/presentation/aiCoach.routes.ts`, 테스트 `salt-server/src/coach/presentation/__tests__/coachFeedbackDto.test.ts`
  - 관련 문서: `FE-REQ-431` · `BFF-REQ-152`
