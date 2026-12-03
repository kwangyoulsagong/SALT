---
id: BFF-REQ-139
split_from: BFF-REQ-049
feature: F014
area: bff
kind: API
title: "금융 팁 > 퀴즈 API 정의 · 연동"
priority: medium
labels: [API 정의, API 연동, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-047-money-tips-query-api.md
---

## Summary

퀴즈 채점과 맞힌 카드 모음 API를 정의한다.

로그인하면 채점 결과를 기록하고, 로그인하지 않아도 풀 수 있다.

---

## API Specs

### POST /api/app/tips/:slug/quiz

- Body `{ "choice": 0 }`. 0 이상 정수.

```json
{ "correct": true, "answer": 0, "explanation": "...", "signedIn": true, "collected": true }
```

### GET /api/app/tips/quiz-cards

- 로그인이 필요하다.

```json
{ "available": 10, "cards": [{ "slug": "...", "title": "...", "question": "...", "answer": "...", "explanation": "...", "collectedAt": "..." }] }
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_QUIZ_CHOICE` | 보기 번호가 틀림 |
| 401 | 로그인 토큰이 거절됨 |
| 429 | 채점을 한 IP에서 1분에 120번 초과 |

---

## API Integration

### 1. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 로그인 | 기록하며 채점 |
| 로그인 안 함 | 기록 없이 채점, `signedIn: false`, `collected: false` |
| 토큰이 있는데 401 | 401. 기록 없는 채점으로 바꾸지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 2 · 5 BFF-REQ-049 · FR-3 · 4 BFF-REQ-138 · FR-6 BFF-REQ-139 · FR-7 BFF-REQ-140
- **2026-11-20**: 금융 팁 화면 옆 영역에서도 때맞춘 팁 사용. 계약 변경 없음
- **2026-11-05**: 목록과 글, 때맞춘 팁, 퀴즈, 내 숫자 API 구현
- 관련 문서: `SRV-REQ-047`, `FE-REQ-060`
