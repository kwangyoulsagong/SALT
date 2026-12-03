---
id: FC-REQ-014
title: 예측 > 독립 데이터 > Deribit DVOL 수집과 판정 기능 정의
feature: F010
area: forecast
kind: FUNC
priority: high
created: 2026-09-30
source: pm/requirements/specs/in-progress/FEATURE-010-judgment-ledger-rule-check.md 기능 요구 7 · 리서치 §7-4 · §10 슬라이스 6
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

Deribit DVOL 수집과 `dvol-sigma@1` 판정을 정의한다.

DVOL 은 목표 비중의 σ 를 더 잘 맞히는지로 쟀고, 결과는 채택 없음이라 σ 는 EWMA 그대로다. 화면에는 보이지 않는다.

---

## Feature Description

### 수집

| 항목 | 값 |
|---|---|
| 원천 | Deribit 공개 API DVOL 1일 종가 |
| 시각 | `observed_at` 은 봉 시작, `available_at` 은 시작 + 1일 |
| 청크 | 500일. 0 이하는 버린다 |
| 저장 | `series_point` 의 `dvol:BTC`, `dvol:ETH`(2021-03-24 부터) |
| 증분 | 마지막 관측 − 7일부터 |

---

### 판정

| 항목 | 결과 |
|---|---|
| 후보 | `blend`(EWMA 와 보정 DVOL 의 분산 평균) 등 |
| 7일 분산 예측 | BTC ΔQLIKE −0.085, ETH −0.074 로 EWMA 를 이김 |
| 목표 비중 성과 | Calmar 0.29 → 0.26 |
| 판정 | 채택 없음 |

- 판정 시작일은 2021-12-29 다.
- 작업 `jobs/dvol_sigma`, 같은 과거 표본으로 `@2` 를 등록하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~2, FR-4~5 이 파일 · FR-3, FR-6, FR-7 FC-REQ-046 (DB-REQ-029 FR-22)
- **2026-12-02**: `ingest_market` 원천 상태와 바이낸스 현물 대상 수정(FC-REQ-030)
- **2026-11-19**: ECOS 코스피 저장 추가
- **2026-11-18**: `ecos` 소스 추가
- **2026-11-12**: 리포트 날짜를 KST 로
- **2026-09-30**: 작성, 채택 없음(`f368464`)
