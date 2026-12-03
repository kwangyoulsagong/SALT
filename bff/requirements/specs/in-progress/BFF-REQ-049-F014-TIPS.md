---
id: BFF-REQ-049
feature: F014
area: bff
kind: API
title: "금융 팁 > 화면 API 정의 · 연동"
priority: medium
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-047-F014-CONTENT.md
---

## Summary

금융 팁 API(`/api/app/tips`)를 정의한다.

글 목록과 본문은 로그인 없이 볼 수 있다. 나에게 맞춘 팁, 퀴즈 기록, 내 숫자로 읽기는 로그인이 필요하다.

## API Specs

| API | 로그인 | 설명 | FR |
|---|---|---|---|
| `GET /` · `GET /:slug` | 불필요 | 목록과 글. `noindex`, `quiz`, `revisions[].changes` | FR-1 · FR-2 · FR-6 |
| `GET /for-me?context=` | 필요 | 때맞춘 팁 0~1개. `context`는 정해진 세 값 | FR-3 |
| `POST /:slug/dismiss` | 필요 | 닫기 | FR-3 |
| `POST /:slug/quiz` | 선택 | `{ choice }` 채점 | FR-6 |
| `GET /quiz-cards` | 필요 | 맞힌 카드 모음 | FR-6 |
| `GET /:slug/my-numbers` | 필요 | 내 숫자로 다시 읽기 | FR-7 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_TIP_CONTEXT` | 모르는 `context` |
| 400 `INVALID_QUIZ_CHOICE` | 보기 번호가 0 이상 정수가 아님 |
| 401 | 로그인이 필요한 API |

## API Integration

### 1. 요청 조건 (FR-1 · FR-5)

| 항목 | 값 |
|---|---|
| 공개 응답 캐시 | `public, max-age=60, stale-while-revalidate=600`. 개인 응답은 `no-store` |
| 공개 API 호출 제한 | IP당 1분 120번 |
| 때맞춘 팁 대기 | 1.5초 |

### 2. 응답 → 화면 매핑

- 서버가 보낸 것 중 정해진 필드만 옮긴다. 사용자 식별 정보와 퀴즈 정답은 버린다.

### 3. 퀴즈 (FR-6)

| 상황 | 결과 |
|---|---|
| 로그인 상태 | 서버에 기록하며 채점 |
| 로그인 안 함 | 기록 없이 채점 |
| 로그인 상태인데 서버가 401 | 그대로 401. 기록 없이 채점하면 카드를 잃는다 |

### 4. 내 숫자 (FR-7)

- 저축 목표와 가계부 급여를 동시에 읽고 필요한 값만 골라 글 서비스에 넘긴다.
- 금액은 계산하지 않는다. 끈 급여 항목은 쓰지 않는다.

| 상황 | 결과 |
|---|---|
| 원천 하나 실패 | 그 원천만 못 읽음 |
| 글 서비스 실패 | `reading: null`. 글의 예시를 보여준다 |
| 401, 404 | 그대로 |

### 5. Empty / Error (FR-4)

| 상황 | 결과 |
|---|---|
| 때맞춘 팁이 시간 초과나 5xx | `tip: null`과 `degraded`. 401은 그대로 |

## Changelog

- 관련 문서: `SRV-REQ-047` FR-6~8 · `bff-architecture.md` §5 · `FE-REQ-060`
- 구현: `services/app-tips.service.ts`(`TIP_FOR_ME_BUDGET_MS` · `answerQuiz`) · `tips.controller.ts` · `tips.routes.ts`(`PUBLIC_TIPS_RATE_LIMIT`, `/quiz-cards` 는 `/:slug` 앞) · `config/server-routes.json` `/content`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-20**: `FE-REQ-060` 3단계 금융 팁(`feat/fe-req-060-s3-tips`, 루트 `requirements/specs/in-progress/MONEY-desktop-tips-slice.md`) — FE 가 기존 `GET /api/app/tips/for-me` 를 금융 팁 오른쪽 사이드에서도 부른다(맥락 savings · household, 로그인일 때만). 이 REQ 계약 · 코드 변경 0 — FE 화면 타입 `TipForMe` 를 `entities/tip` 에 옮겨 적음
- **2026-11-05**: 금융 팁 S2a — to-do → in-progress. FR-1~5 done · 라우팅 표 `/content` → platform. 커밋 `36d1f7b9`
- **2026-11-05**: 금융 팁 S2b — FR-6 신설 · done(퀴즈 풀이 · 카드 모음) · 글 응답에 `quiz` · `changes`. 커밋 `4b5a294b`
- **2026-11-05**: 금융 팁 S2d — FR-7 신설 · done(내 숫자 — 원천 둘 → content). 글 응답 `myNumbers`. 커밋 `633057ad`
- **2026-11-05**: 금융 팁 S2d 확인 2회차 — FR-7 의 순서(원천 `allSettled` → 칸만 고름 · 원천 401 이면 계산 안 부름)를 규칙으로(`bff-architecture.md` §5 한 줄)
- **2026-10-30**: 신규(to-do)
