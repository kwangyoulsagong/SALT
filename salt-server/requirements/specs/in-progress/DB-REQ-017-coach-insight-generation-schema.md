---
id: DB-REQ-017
feature: F004
area: db
kind: SCHEMA
title: "코치 > 인사이트와 생성 기록 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-004-market-preview-coach-feature.md
---

## Summary

코치 추천과 피드백이 저장되는 `investment_insights` 와 생성 기록 표를 정의한다.

추천과 피드백은 같은 표에 쌓이고, 피드백은 `dedupeKey` 의 `feedback:` 접두사로 가른다.

---

## Data Definition

### investment_insights

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid | |
| `user_id` | text | 사용자 |
| `symbol`, `asset_type` | null 가능 | 종목 |
| `type` | `InsightType` | `ai_coach`, `smart_buy_zone`, `behavior_analysis`, `risk_alert` 등 |
| `title`, `summary` | text | |
| `severity` | int | 기본 0 |
| `confidence` | float, null | 새 코드는 쓰지 않는다 |
| `payload` | json, null | 표시용 스냅샷. 조회 조건으로 쓰지 않는다 |
| `dedupe_key` | text | 기본 `default` |
| `created_at`, `expires_at` | timestamp | |

| 제약과 인덱스 | |
|---|---|
| 유일 | `(user_id, type, dedupe_key)` |
| 인덱스 | `(user_id, type)`, `(user_id, created_at)` |

- `kind`, `action`, `score`, `signal_type`, `generated_at` 열과 `coach_feedbacks` 표는 없다.
- `smart_buy_zone` 은 enum 에 남긴다. 보유 종목은 익절 계획 가격, 미보유 종목은 과거 가격 분포의 관찰 구간을 남긴다.
- 저장 추천 성적은 이 표가 아니라 추천 원장에서 읽는다.

### coach_generation_logs

| 컬럼 | 설명 |
|---|---|
| `id`, `user_id` | |
| `requested_at` | 재생성 5분 대기를 판정한다 |
| `source` | `worker`, `manual` |
| `status` | `running`, `succeeded`, `failed`, `cooldown_rejected` |
| `llm_source` | `llm`, `rule`. null 가능 |
| `duration_ms`, `error_code` | null 가능 |

| 인덱스 | |
|---|---|
| `(user_id, requested_at DESC)` | 마지막 요청 시각 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8, FR-10~15, FR-30~31 이 파일(승격 열과 `CoachFeedback` 은 만들지 않음). FR-20~22 DB-REQ-088. FR-50~59, 60, 64 DB-REQ-089. FR-61~63, 65 DB-REQ-090. FR-32 폐기, FR-40~42 대상 없음
- **2026-11-17**: `price_history` 중복 인덱스 삭제
- **2026-11-13**: 인사이트 upsert 의 `create` 에 `dedupeKey` 누락 수정
- **2026-11-10**: 판단은 숨기지 않음(`ADR-010` v2). `judgment_ledger.asset_class` 추가, 최근 사례 인덱스
- **2026-10-07**: FR-65 `llm_call_logs`
- **2026-09-29**: FR-60, 62~64 판단 원장과 표본 출처
- **2026-09-28**: FR-61 추천 원장
- **2026-09-23**: FR-20~22 프로필 열
- **2026-09-21**: FR-30 개정, FR-50~59 종목 판단과 게이지
- **2026-09-09**: 신규
