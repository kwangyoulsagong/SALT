---
id: DB-REQ-019
feature: F004
area: db
kind: MIGRATION
title: 코치 > AI 추천 > 생성 기록 표 스키마 정의
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

AI 코치 추천의 생성 기록 표 마이그레이션을 정의한다.

사용자가 언제 어떤 경로로 추천 생성을 요청했고 얼마나 걸려 어떻게 끝났는지 한 행씩 남긴다. 추가만 하는 마이그레이션이다.

---

## Data Definition

### 마이그레이션

| 이름 | 되돌리기 |
|---|---|
| `20260923042043_add_coach_generation_log` | 표 drop. 새 데이터만 잃는다 |

### `coach_generation_logs`

| 컬럼 | 타입 | 필수 |
|---|---|---|
| `id` | text | 기본 키 |
| `user_id` | text | 필수. 사용자 삭제 때 함께 삭제 |
| `requested_at` | timestamp(3) | 필수 |
| `source` | text | 필수 |
| `status` | text | 필수 |
| `llm_source` | text | 선택 |
| `duration_ms` | integer | 선택 |
| `error_code` | text | 선택 |

- 인덱스: `(user_id, requested_at DESC)`

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-40·42 DB-REQ-019-03 · FR-30·31·43·44 DB-REQ-019-04. 스키마 `DB-REQ-017`, 구현 `SRV-REQ-026`
- **2026-11-19**: 컬럼 백필, 매핑 시드, `mode` 열(FR-1~5·10~17·20~24·41·45·46, M1~M5·M8)을 원장 표로 대체(`WEB-perf-req-close-slice.md`, `SRV-REQ-024`)
- **2026-09-21**: 게이지 적중률 표 추가, 종목 판단은 지표 적중 기록과 잇지 않기로 함
- **2026-09-09**: 처음 작성
