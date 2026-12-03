---
id: SRV-REQ-209
split_from: SRV-REQ-047
feature: F014
area: server
kind: API
title: "금융 팁 > 퀴즈 채점 API 정의"
priority: medium
labels: [API 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

글마다의 퀴즈를 채점하고 맞힌 카드를 모아 주는 API를 정의한다.

로그인 없이도 채점할 수 있고, 로그인해서 처음 맞히면 카드가 된다.

---

## API Specs

### POST /api/content/tips/{slug}/quiz

- 로그인 없이. 기록하지 않는다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `choice` | 0~9 | O | 보기 번호(0부터) |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `correct`, `answer`, `explanation` | 정답 여부, 정답 번호, 풀이 |

### POST /api/content/me/quiz/{slug}

- 로그인. 채점하고 기록한다. 요청은 위와 같다.

#### Response — 200

| 필드 | 설명 |
|---|---|
| `correct`, `answer`, `explanation` | 위와 같다 |
| `collected` | 이번에 처음 카드가 됐을 때만 `true` |

### GET /api/content/me/quiz-cards

#### Response — 200

| 필드 | 설명 |
|---|---|
| `available` | 풀 수 있는 문제 수 |
| `cards[]` | `slug`, `title`, `question`, `answer`, `explanation`, `collectedAt`. 최근 먼저 |

#### Error

| 코드 | 경우 |
|---|---|
| 404 `TIP_QUIZ_NOT_FOUND` | 퀴즈 없는 글 |
| 400 | 보기 번호 범위 밖 |

---

## API Integration

### 1. Empty / Error

| 상황 | 결과 |
|---|---|
| 원문에서 빠진 글의 카드 | 숨긴다 |
| 공개 꺼짐 | `available: 0`, `cards: []` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-047` 첫 파일의 대응 줄 참고
