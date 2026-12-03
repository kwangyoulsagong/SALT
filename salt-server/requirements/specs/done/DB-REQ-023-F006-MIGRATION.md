---
id: DB-REQ-023
feature: F006
area: db
kind: MIGRATION
title: "코치 > 대화 > 마이그레이션 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 대화 표를 만드는 마이그레이션의 순서, 내용, 되돌리기, 보존 규칙을 정의한다.

대화 목록 표와 메시지 표를 먼저 만들고, 그 뒤에 답에 붙는 추천 카드 컬럼을 더한다. 기존 데이터는 건드리지 않고, 대화는 자동으로 지우지 않는다.

---

## Data Definition

### 순서

| 순서 | 마이그레이션 | 내용 | 되돌리기 |
|---|---|---|---|
| 1 | `20261118300000_coach_conversation` | `coach_conversations`, `coach_messages` 신설 | 표 삭제 |
| 2 | `20261118400000_coach_message_card` | `coach_messages` 에 `card_payload`, `insight_id` 추가 | 컬럼 삭제 |

- 2번은 1번 뒤에 적용한다.
- 두 마이그레이션 모두 추가만 한다. 지우는 것이 없어 적용 전 덤프는 필수가 아니다.

---

### coach_conversations

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | text, PK | |
| `user_id` | text | |
| `title` | text, null | |
| `message_count` | integer, 기본 `0` | |
| `last_message_at` | timestamp | |
| `created_at` | timestamp, 기본 지금 | |

- 인덱스: `(user_id, last_message_at DESC)`.

---

### coach_messages

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | text, PK | |
| `conversation_id` | text | 대화를 지우면 같이 지워진다 |
| `user_id` | text | |
| `role` | text | `user` \| `assistant` |
| `content` | text, 기본 `''` | |
| `intent` | text, null | |
| `status` | text, 기본 `complete` | `streaming` \| `complete` \| `failed` |
| `explanation_source` | text, null | `rule` \| `llm` |
| `links_json` | jsonb, null | |
| `gaps` | text[] | |
| `error_code` | text, null | |
| `card_payload` | jsonb, null | `assistant` 메시지에만 있을 수 있다 |
| `insight_id` | text, null | `investment_insights` 를 가리킨다. 추천 행을 지우면 `null` 이 된다 |
| `created_at`, `updated_at` | timestamp | |

- 인덱스: `(conversation_id, created_at DESC)`, `(user_id)`, `(insight_id)`.
- 추천 정리 작업이 대화를 지우지 않는다.

---

### 보존과 되돌리기

| 항목 | 내용 |
|---|---|
| 자동 삭제 | 최근 질문 100개 또는 90일을 넘은 메시지를 지운다 |
| 보관 처리 | DB-REQ-021 이 정한다 |
| 기능 끄기 | 경로를 해제하면 된다. 표는 지우지 않는다 |
| 표 삭제 | 대화가 사라지므로 먼저 `pg_dump` 를 뜨고 사용자에게 알린다 |
| 추천 질문 | DB 에 두지 않는다. 화면 문구다 (`지금 팔 때인가?`, `이번 주 얼마 넣을까?`, `내 포트폴리오 위험한가?`, `내가 뭘 잘못했나?`) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3, FR-5, FR-24, FR-30, FR-31, FR-40, FR-41 이 파일 · M3(패널 배치)는 DB-REQ-023-02 · FR-4, FR-10~15, FR-50~53 은 대체 또는 보류 · FR-20~23 은 `DB-REQ-021` FR-11 로 이동 · FR-54 는 마이그레이션 없음
- **2026-11-19**: FR 대조 후 완료. 알림 관련 컬럼은 만들지 않음(알림은 Kotlin `notification`, `20261106120000_drop_legacy_notification`)
- **2026-09-21**: `ADR-002` 에 따라 환율 마이그레이션 보류
- **2026-09-09**: 신규
