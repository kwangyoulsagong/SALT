---
id: BFF-REQ-003
title: Investment Coach BFF > 행동 코치 API 정의 · 연동
priority: medium
labels: [API 연동, API 정의, 계약 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

서버 행동 분석을 코치 카드와 추천 규칙으로 바꾸는 `/api/app/behavior-coach`를 정의한다.

## API Specs

### 행동 코치

```
GET /api/app/behavior-coach
```

| 필드 | 설명 |
|---|---|
| `status` · `tags` · `recommendedRules` · `evidence` | 서버 값 |
| `cards[]` | 서버 `warnings[]` 변환: `id` · `title` · `message` · `severity` · `confidence` · `factCode` · `params` |

## API Integration

### 1. 요청 조건

- 토큰을 서버 `/behavior-coach`에 전달한다. controller는 service 호출과 envelope만.

### 2. 응답 → 화면 매핑

| 서버 | 화면 |
|---|---|
| `severity >= 80` | `danger` |
| 그 밖 | `warning` |

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 거래 부족 | `status`와 `recommendedRules`로 표현 |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 이전 구현 위치: `bff/src/rest/routes/behavior-coach.routes.ts`, `bff/src/rest/controllers/behavior-coach.controller.ts`, `bff/src/services/app-behavior-coach.service.ts`
