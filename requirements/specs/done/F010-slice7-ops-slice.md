---
id: SLICE-F010-7-OPS
title: 루트 > 판단 > 운영 게이트·LLM 상한·점검 슬라이스
priority: high
labels: [슬라이스, 루트]
created: 2026-10-07
revised: 2026-12-03
---

## Summary

재료 신선도 게이트, 해설 LLM 하루 상한, 운영 점검의 슬라이스를 정의한다.

재료가 오래되면 판정과 목표 비중 표시가 `stale_inputs` 로 막히고, 해설 호출이 상한에 닿으면 템플릿 해설이 나가며, 배치가 멈춘 것은 `forecast.ops_check` 와 WARN 로그에 남는다.

---

## 범위

### 신선도

| 재료 | 기준 |
|---|---|
| 시세 | 30분 |
| 단타 1시간봉 지표 | 3시간 |
| 장기 일봉 지표 | 3일 |

- 시각을 모르는 재료는 오래됐다고 보지 않고 결측으로 다룬다.
- 점수와 사전등록 채점, 판단 원장 발행은 바뀌지 않는다. 화면 표시만 막는다.
- 시장 심리는 게이트에 넣지 않는다.

### LLM 상한 (24시간 rolling)

| 대상 | 상한 | env |
|---|---|---|
| 사용자 | 30회 | `LLM_USER_DAILY_CALL_LIMIT` |
| 전체 시도 | 300회 | `LLM_DAILY_CALL_LIMIT` |
| 전체 토큰 | 150만 | `LLM_DAILY_TOKEN_LIMIT` |

- 상한에 닿거나 원장을 못 읽으면 부르지 않고 `source: "template"` 해설을 낸다.
- 시도 단위로 `public.llm_call_logs` 에 한 행씩 기록한다. 재시도는 429, 5xx, 응답 없음만 한다.
- 동시 요청에는 락을 두지 않는다.

### 영역

| 영역 | 내용 |
|---|---|
| 서버 | 신선도 게이트 (SRV-REQ-024), 상한과 시도 기록 (SRV-REQ-025) |
| DB | `llm_call_logs` (DB-REQ-017), `ops_check` 90일 보존 (DB-REQ-029) |
| 예측 | 운영 점검. `rule_ic` 는 마지막 성공에서 156시간이 지나면 돈다 (FC-REQ-018) |
| BFF, 프론트 | `stale_inputs` 사유와 막힘 문구 (BFF-REQ-039, BFF-REQ-041, FE-REQ-040, FE-REQ-042) |

- 운영 점검은 막지 않는다.
- 마이그레이션은 `20261007015852_llm_call_logs`, `20261007100000_forecast_ops_check` 다.

### 제외

| 대상 | 내용 |
|---|---|
| Redis 캐시 | 두지 않는다 |
| 상장폐지 종목 백필 | 하지 않고 생존 편향은 고지한다 |
| 재학습 트리거 | 채택된 확률 모델이 없어 운영 점검으로 대신한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: SRV-REQ-024 FR-194~196 · SRV-REQ-025 FR-62~64 · DB-REQ-017 FR-65 · DB-REQ-029 FR-24 · FC-REQ-018 · BFF-REQ-039 FR-7 · BFF-REQ-041 FR-7 · FE-REQ-040 FR-15 · FE-REQ-042 FR-14 이 파일
- **2026-10-07**: 처음 작성. `bc2fbf0`, `1efb44d`, `59c75db`, `42df20b`. 확인은 `requirements/reports/checklists/F010-slice7-ops.md`
