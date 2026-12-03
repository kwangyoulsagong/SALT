---
id: DB-REQ-029
feature: F008
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
title: "전망 > forecast 스키마 > 가격 봉 · 작업 · 모델 · 일봉 종가 뷰 스키마 정의"
priority: high
labels: [스키마 정의, 전망]
created: 2026-09-23
revised: 2026-12-03
---

## Summary

`forecast` 스키마의 가격 봉, 작업 기록, 모델 표와 일봉 종가 뷰를 정의한다.

예측 배치가 쓰고 서버는 뷰만 읽는다. 표는 SQL 마이그레이션으로 만들고 Prisma 모델은 두지 않는다.

---

## Data Definition

### 공통

| 항목 | 값 |
|---|---|
| 스키마 | `forecast` |
| 만드는 방법 | SQL 전용 마이그레이션 |
| 쓰기 | 예측(`salt-forecast`)만 |
| 서버 읽기 | 뷰만 `$queryRaw` 로 읽는다 |
| 마이그레이션 이력 | 한 벌 |

---

### price_bar

| 컬럼 | 설명 |
|---|---|
| `source`, `symbol`, `interval`, `open_time` | 기본키 |
| `close_time`, `available_at` | 봉이 닫힌 시각과 쓸 수 있게 된 시각 |
| 시가, 고가, 저가, 종가 | numeric |
| `volume`, `ingested_at` | 거래량, 받은 시각 |

---

### 작업과 모델

| 표 | 내용 |
|---|---|
| `job_run`, `source_status` | 배치 작업 기록과 원천 상태 |
| `model` | `model_version`(PK), `name`, `params`(jsonb), `created_at` |

---

### v_daily_close

| 항목 | 값 |
|---|---|
| 대상 | 업비트 일봉과 국내 주식(`source = 'kis'`) 일봉 |
| 컬럼 | `symbol`, `open_time`, `available_at`, `close` |
| 쓰임 | 차트 과거 선 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 · 13 이 파일 · FR-4~8 · 18 · 25(gate) DB-REQ-029-02 · FR-14~17 · 25(사건) DB-REQ-029-03 · FR-19~21 DB-REQ-029-04 · FR-22~24 DB-REQ-029-05
- **2026-11-18**: `personal_projection` 표와 뷰 추가(`MONEY-O4-personal-projection-scoring-slice`)
- **2026-11-17**: 국내 실적 뷰 둘을 서버가 읽음(`DB-REQ-034`)
- **2026-11-12**: 주간 변동 범위 조회 경로 삭제. 예측 생성은 그대로
- **2026-11-02**: `v_event_card` 를 `DB-REQ-034` 가 넓힘
- **2026-10-29**: 전수 조사 뒤 done. 온톨로지와 계정 분리는 범위 밖
- **2026-10-09**: `v_daily_close` 에 국내 주식 추가(`20261009100000_forecast_daily_close_kr_stock`)
- **2026-10-07**: 판정 창 열(`20261007120000_forecast_claim_window`)과 `ops_check` 추가(`FC-REQ-018` · `FC-REQ-019`)
- **2026-10-06**: 뉴스 표 추가(`FC-REQ-016`)
- **2026-09-30**: 시장 경고 추가(`FC-REQ-014`)
- **2026-09-29**: 사전등록 · 국면 · 목표 비중 추가(`FC-REQ-008` · `FC-REQ-010` · `FC-REQ-013`)
- **2026-09-28**: 빗나간 건 종류 맞춤(`20260928100000_forecast_card_misses_kind`)
- **2026-09-23**: 처음 씀. 이후 사건 · 쏠림 표 추가(`FC-REQ-005` · `FC-REQ-007`)
- 참조: `FEATURE-008`, `FEATURE-009`, `DB-REQ-030`, `F008-slice24-kr-market-events-slice`
