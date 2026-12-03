---
id: SRV-REQ-074
split_from: SRV-REQ-001
title: "코치 > 추천 피드백 API 정의"
priority: high
labels: [API 정의, 코치]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

추천에 대한 사용자 피드백을 남기는 API를 정의한다.

따랐는지 무시했는지를 기록한다. 주문은 실행하지 않는다.

---

## API Specs

### POST /api/ai-coach/feedback

- 피드백을 인사이트로 저장한다. `payload.kind` 는 `coach_feedback` 이다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 1~20자 |
| `mode` | `scalp` \| `long_term` | O | 모드 |
| `action` | `followed` \| `ignored` \| `saved` \| `dismissed` | O | 사용자 행동 |
| `insightId` | string | X | 대상 추천 |
| `outcome` | `unknown` \| `profit` \| `loss` \| `breakeven` | X | 기본 `unknown` |
| `note` | string | X | 500자 이하 |

#### Response — 201

- 저장한 인사이트를 준다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 값의 형식이 틀렸다 |
| 401 | 로그인하지 않았다 |

---

## API Integration

### 1. 요청 조건

- 로그인한 사용자만 남길 수 있다.

### 2. 검증

- 저장해도 주문 번호나 주문 상태가 생기지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-001 에서 피드백 부분
