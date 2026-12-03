---
id: DB-REQ-123
split_from: DB-REQ-041
feature: F016
area: db
kind: SCHEMA
title: "시장 > 왜 움직였나 > VI 사건 · 시장 조치 스키마 정의"
priority: high
labels: [스키마 정의, 시장]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

종목별 변동성 완화 장치 발동 기록과 시장 전체의 서킷브레이커 · 사이드카 기록을 정의한다.

VI 는 종목과 발동 시각마다 한 행이고, 시장 조치는 시장, 거래일, 종류, 단계마다 한 행이다.

---

## Data Definition

### kr_vi_event

| 컬럼 | 설명 |
|---|---|
| `code`, `triggered_at` | PK |
| `released_at` | 해제 시각, null |
| `kind` | `static` \| `dynamic` \| `both` |
| `trigger_price` | 발동가 |
| `static_gap_rate`, `dynamic_gap_rate` | 괴리율 |
| `trigger_count` | 횟수 |
| `collected_at` | |

- FK 는 없다. ETN(`Q` 접두)과 마스터에 없는 코드가 섞여 온다.
- 보존 400일. 5,000행씩 지운다.
- 최신 사건 조회는 표가 작으면 순차 스캔(0.17ms), 커지면 PK 를 쓴다.
- 마이그레이션 `20261106140100_kr_vi_event`.

---

### kr_market_action

| 컬럼 | 설명 |
|---|---|
| `market`, `trade_date`, `kind`, `stage` | PK |
| `market` | `KOSPI` \| `KOSDAQ` |
| `kind` | `circuit_breaker` \| `sidecar` |
| `direction` | `up` \| `down` |
| `started_at`, `ended_at` | 끝은 null 가능 |
| `source` | `feed` \| `inferred` |

- upsert 는 끝 시각만 채우고, `feed` 값이 `inferred` 값을 이긴다.
- 하루 0 ~ 6행이다. 조회 0.12ms.
- 마이그레이션 `20261106140200_kr_market_action`.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2, FR-3 (DB-REQ-041 에서 나눔)
- **2026-11-06**: 신규
