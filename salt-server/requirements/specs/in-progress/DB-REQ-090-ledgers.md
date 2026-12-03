---
id: DB-REQ-090
split_from: DB-REQ-017
feature: F004
area: db
kind: SCHEMA
title: "코치 > 추천 · 판단 원장과 LLM 호출 원장 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-004-market-preview-coach-feature.md
---

## Summary

지우거나 고치지 않고 쌓는 추천 원장, 판단 원장, 대량 체결 열, LLM 호출 원장을 정의한다.

나중에 성적을 매기고 비용을 세는 근거가 되는 표들이다.

---

## Data Definition

### coach_recommendation_snapshots

| 컬럼 | 설명 |
|---|---|
| `user_id`, `symbol`, `mode`, `action` | `mode` 는 지금 `long_term` |
| `signal_type` | `coach.<action>` |
| `score`, `reasons`, `entry_price`, `judged_at` | |
| `sample_origin` | `live`, `backtest`, `synthetic` |
| `exit_price`, `return_rate`, `outcome`, `evaluated_at` | 채점 |

| 제약과 인덱스 | |
|---|---|
| 유일 | `(user_id, symbol, action, judged_at)` |
| 인덱스 | `(user_id, signal_type, outcome, judged_at DESC)`, `(evaluated_at, judged_at)` |

### judgment_ledger

| 컬럼 | 설명 |
|---|---|
| `symbol`, `mode`, `as_of_date` | 하루 한 행 |
| `decided_at`, `rule_version`, `score`, `action` | |
| `components`, `materials` | jsonb. 항목별 기여와 재료 값 |
| `missing_data` | text[] |
| `regime` | BTC 기준 시장 국면 |
| `asset_class` | 코인과 국내 구분. 기본값 없음 |
| `entry_price`, `entry_observed_at`, `sample_origin` | |

| 제약 | |
|---|---|
| 유일 | `(symbol, mode, as_of_date)` |
| 인덱스 | `(as_of_date)` |
| 변경 | UPDATE 트리거가 막는다 |

### whale_transactions 의 발생 시각

| 컬럼 | 설명 |
|---|---|
| `traded_at` | 거래소 체결 시각 |
| `sequential_id` | 거래소 체결 id |
| `detected_at` | 우리가 저장한 시각 |

| 제약 | |
|---|---|
| 유일 | `(symbol, sequential_id)` |
| 인덱스 | `(symbol, traded_at)` |

### llm_call_logs

| 컬럼 | 설명 |
|---|---|
| `id`, `user_id` | 사용자가 지워지면 null |
| `purpose`, `provider`, `model` | `provider` 는 `gemini`, `local_claude`, `local_codex` |
| `requested_at`, `duration_ms`, `ok`, `error_code` | |
| `prompt_tokens`, `output_tokens`, `total_tokens` | null 가능 |
| `dropped_sentences` | 검사에서 버린 문장 수. 성공만 |

| 인덱스 | |
|---|---|
| `(requested_at)`, `(user_id, requested_at)` | |

- 프롬프트와 응답 원문은 저장하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-61~63, FR-65 이 파일
