---
id: BFF-REQ-152
feature: F004
area: bff
kind: API
title: "투자 > 종목 판단 > 피드백 이유 목록 API 연동"
priority: medium
labels: [API 연동, 투자]
created: 2026-12-04
---

## Summary

종목 판단 피드백의 이유 목록을 화면용 경로로 연다.

서버 `GET /api/ai-coach/feedback/reasons`(SRV-REQ-250)를 부르고 순서 · 문구를 그대로 넘긴다. 저장 경로 `POST /api/app/ai-coach/feedback` 는 그대로이고 새 필드 `verdict` · `reason` 이 그대로 지나간다.

---

## API Specs

### GET /api/app/ai-coach/feedback/reasons

- 로그인이 필요하다.

```json
{
  "success": true,
  "data": {
    "reasons": [
      { "code": "wrong_direction", "label": "예상과 반대로 움직였어요" },
      { "code": "weak_basis", "label": "근거가 부족해요" }
    ]
  }
}
```

### Error

| 코드 | 경우 |
|---|---|
| 401 | 로그인 안 함 |
| 그 밖 | 서버 오류를 그대로 전달 |

---

## API Integration

### 1. 요청 조건

- 조회라서 서버가 응답하지 않으면 한 번만 다시 부른다.

### 2. 응답 → 화면 매핑

- `code` 와 `label` 만 넘긴다. 둘 중 하나가 빈 문자열이거나 문자열이 아닌 항목은 버린다. 응답이 깨졌으면 빈 목록이다.

---

## Changelog

- **2026-12-04**: 새로 씀 · 구현 · done. 검증 `bff/requirements/reports/checklists/BFF-REQ-152.md`
- 구현: BFF `bff/src/rest/routes/ai-coach.routes.ts` · `bff/src/rest/controllers/ai-coach.controller.ts` · `bff/src/services/app-ai-coach.service.ts` · `bff/src/services/coach-feedback.viewmodel.ts`, 테스트 `bff/src/services/__tests__/coach-feedback.viewmodel.test.ts`
  - 관련 문서: `FE-REQ-431` · `SRV-REQ-250`
