---
id: FC-REQ-018
title: 예측 > 운영 > 정기 작업과 원장 점검 기능 정의
feature: F010
area: forecast
kind: FUNC
priority: high
created: 2026-10-07
source: pm/requirements/specs/in-progress/FEATURE-010-judgment-ledger-rule-check.md 기능 요구 8 · 리서치 §10 슬라이스 7
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

`ops_monitor` 가 정기 작업과 라이브 원장의 빈 날을 점검하는 동작을 정의한다.

매시 점검해 `forecast.ops_check` 에 기록하고 경고 로그를 남긴다. 배치를 막거나 재실행하지 않고, 화면에는 보이지 않는다.

---

## Feature Description

### 작업 기대표

| 작업 | 주기 허용 |
|---|---|
| `news` | 3시간 |
| 매일 단계 `ingest_prices`, `ingest_market`, `backfill_whale`, `daily`, `ingest_kr_stock`, `kr_daily`, `kr_volatility`, `events`, `signals`, `volatility`, `market_regime`, `target_weight_live` | 26시간 |
| `rule_ic` | 8일 |

| 판정 | 뜻 |
|---|---|
| `ok` | 정상 |
| `failed` | 실패(지연보다 먼저 판정) |
| `overdue` | 지연 |
| `never` | 성공한 적 없음 |

- 오류는 타입만 남긴다.

---

### 원장 점검

| 대상 | 판정 |
|---|---|
| 목표 비중 주간 원장 | 월요일 00:00 UTC 리밸런스에서 24시간이 마감. `ok`, `due`(마감 전), `late`, `missing` |
| 매일 판단 원장(코인, `sample_origin = live`) | 어제까지 7일 중 첫 발행일 이후 빈 날이면 `missing`, 행이 없으면 `never` |

---

### 기록과 보존

| 항목 | 동작 |
|---|---|
| 키 | (`as_of` 를 정시로 내림, `subject`) upsert |
| 읽기 | `as_of` 까지만 |
| 보존 | `job_run` 과 `ops_check` 는 90일 |
| `--dry-run` | 지울 개수만 보인다 |

---

### 실행

| 항목 | 동작 |
|---|---|
| 매시 | `news` 다음, `due --hours 0.75` |
| 매일 | 일일 단계 끝에 한 번 |
| `rule_ic` 선택 | 마지막 성공 뒤 156시간이 지나면 |

- 상태 값 `under_nominal` 은 개인 커버리지 점검에 쓴다(FC-REQ-024).
- 뉴스 작업은 20분 상한이 있고, 작업 락은 잡은 직후 커밋한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7 이 파일
- **2026-11-18**: `under_nominal` 상태 추가
- **2026-11-10**: 작업 락이 VACUUM 을 막던 결함과 시간 상한 수정, 판단 원장 점검을 코인만으로
- **2026-10-29**: 기대표 12단계로 정정, done
- **2026-10-07**: 작성(`59c75db`, `42df20b`)
