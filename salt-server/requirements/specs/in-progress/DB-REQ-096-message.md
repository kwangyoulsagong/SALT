---
id: DB-REQ-096
split_from: DB-REQ-021
feature: F006
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-006-coach-conversation-ia-feature.md
title: "코치 > 대화 > 메시지 스키마 정의"
priority: critical
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

대화의 메시지를 저장하는 `coach_messages` 표를 정의한다.

사용자 질문과 코치 답이 한 행씩 쌓이고, 답에는 상태, 추천 카드, 이동 링크가 함께 남는다.

---

## Data Definition

### coach_messages

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid PK | 메시지 id |
| `conversation_id` | uuid FK | 대화를 지우면 함께 지워진다 |
| `user_id` | string | 소유 사용자 |
| `role` | string | `user`, `assistant` |
| `content` | string, 기본 빈 글 | 질문과 답. 작성 지시문은 저장하지 않는다 |
| `intent` | string, null | 질문 분류. 답 행에만 |
| `status` | string, 기본 `complete` | `streaming`, `complete`, `failed` |
| `explanationSource` (`explanation_source`) | string, null | `rule`, `llm`. 지금은 `rule` 만 |
| `links_json` | json, null | 답 아래 화면 이동 코드. 검색 조건으로 쓰지 않는다 |
| `gaps` | string[] | 읽지 못한 재료 |
| `error_code` | string, null | 실패한 답도 대화에 남긴다 |
| `card_payload` | json, null | 그 시점의 추천 카드 완성 객체. 조각으로 받지 않는다 |
| `insight_id` | string, null | 카드가 가져온 추천. 추천이 지워지면 null |
| `created_at`, `updated_at` | datetime | 만든 시각, 바뀐 시각 |

- 질문 행에는 카드가 없다(DB 제약).
- 추천 행은 덮어써지므로 카드 내용은 `card_payload` 가 기준이다.

---

### 인덱스

| 인덱스 | 쓰임 |
|---|---|
| `(conversation_id, created_at DESC)` | 최신부터 읽기 |
| `(user_id)` | 사용자별 삭제 |
| `(insight_id)` | 추천 삭제 |

- 마이그레이션: `20261118300000_coach_conversation`, `20261118400000_coach_message_card`
- 사용 토큰 수 칼럼은 아직 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-021 의 Changelog 에 대응표가 있다
