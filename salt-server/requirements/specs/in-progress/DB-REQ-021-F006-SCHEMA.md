---
id: DB-REQ-021
feature: F006
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-006-coach-conversation-ia.md
title: "코치 > 대화 스키마 정의"
priority: critical
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 대화 한 건을 저장하는 `coach_conversations` 표를 정의한다.

사용자마다 대화 목록이 최신순으로 읽히고, 메시지 수는 표에 함께 적혀 있다.

---

## Data Definition

### coach_conversations

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid PK | 대화 id |
| `user_id` | string | 소유 사용자. 사용자 표 관계는 없다 |
| `title` | string, null | 첫 메시지에서 만든다. 못 만들어도 대화는 생긴다 |
| `message_count` | int, 기본 0 | 메시지 수. 목록에서 다시 세지 않는다 |
| `last_message_at` | datetime | 마지막 메시지 시각 |
| `created_at` | datetime | 만든 시각 |

---

### 인덱스 · 보관

| 항목 | 값 |
|---|---|
| 인덱스 | `(user_id, last_message_at DESC)` |
| 마이그레이션 | `20261118300000_coach_conversation` |
| 데이터 등급 | `record` |
| 계정 삭제 | 삭제 목록에 들어 있다 |
| 오래된 대화 | 보관 처리 칼럼은 아직 없다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 10 · 12 이 파일 · FR-2~9 DB-REQ-021-02 · FR-20~24 DB-REQ-021-03 · FR-50~52 · 55~57 DB-REQ-021-04 · FR-11 은 아직 · FR-30~33 · 40~43 · 53 · 54 · 58 은 대체
- **2026-11-19**: 보관 한도 메서드(`DB-REQ-022` FR-85), 남은 FR 대조(`WEB-perf-req-close-slice.md`). 홈 · 알림 · 온보딩 · 설정은 `SRV-REQ-048` · `BFF-REQ-046` · `FE-REQ-055` 등으로 대체. 남은 것은 LLM 경로, 앱, 아카이브. `panel_layouts` 구현
- **2026-11-18**: 대화 표 둘과 추천 카드 칼럼 구현(`F006-coach-conversation-slice`)
- **2026-11-06**: 옛 3단계 온보딩 은퇴(`FEATURE-015`)
- **2026-10-29**: `kr_stock` 은 원화. 환율은 미국 주식 착수 때
- **2026-09-21**: `ADR-002` 반영, 홈 3블록, 알림 1종, 포지션은 새 표 없음
- **2026-09-09**: 처음 씀(`FEATURE-006`, `DB-REQ-001` · `002` · `005` · `017` · `022`~`024`, `SRV-REQ-028`~`031`)
- 참조: `SRV-REQ-030`, `DB-REQ-023`, `DB-REQ-024`, `SRV-REQ-031`, `DB-REQ-002`, `DB-REQ-005`, `MONEY-S3a-identity-shell-slice`, `FE-REQ-069`, `FE-REQ-054`, `FE-REQ-022`, `FE-REQ-023`, `FE-REQ-030`, `DB-REQ-017`
