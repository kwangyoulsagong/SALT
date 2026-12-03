---
id: FC-REQ-024
title: 예측 > 개인 재무 전망 > 구간 채점과 물가지수 수집 기능 정의
feature: F012
area: forecast
kind: FUNC
priority: high
created: 2026-10-30
source: requirements/decisions/ADR-007-forecast-ontology-schema-owner.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

저축 도달 구간과 월말 지출 착지 구간의 채점, 물가지수 수집을 정의한다.

서비스가 발행한 구간을 매일 채점해 커버리지를 낸다. 금액 원본과 원 사용자 id 는 forecast 에 두지 않는다.

---

## Feature Description

### 읽기

| 항목 | 동작 |
|---|---|
| 원천 | `savings.v_projection_outcome_export`, `household.v_landing_outcome_export` |
| 사용자 | 뷰의 `sha256(user_id)` |
| 가계부 결과 | below, inside, above 만 |
| 저축 결과 | 도달한 달 |
| 저장 | `personal_projection` |
| 원천에서 사라진 사본 | 지운다 |

---

### 채점

| 항목 | 동작 |
|---|---|
| 대상 | 3, 6개월 전 도달 구간, 지난달 같은 날짜의 착지 구간 |
| 셈 | 목표·달마다 마지막 발행만. 구간 끝 값 포함 |
| `not_reachable` | 구간 없음으로 채점에서 뺀다 |
| 저장 | `personal_projection_score` |
| 집계 | `v_personal_coverage`(종류, 기간, 구간 수, 적중 수) |
| 작업 | `personal_scoring`(매일) |

- 서비스 화면 예: "이 계산기의 90% 구간은 지난 6개월간 실제로 87% 맞았다".
- 점검: 6개월 표본 20건 이상에서 커버리지 70% 미만이면 `ops_check` `personal_coverage:*`.

---

### 물가지수

| 항목 | 값 |
|---|---|
| 원천 | ECOS 901Y009 |
| `available_at` | 국가데이터처 보도 시각 |
| 기준 개편 | 시리즈를 통째로 교체 |
| 키 없음 | 물가 수집만 건너뛴다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7 이 파일 · FR-1, FR-5 는 이벤트 구독 대신 export 뷰로 정정
- **2026-11-19**: ECOS 코스피 수집 함수 추가, 이 동작 무변경
- **2026-11-18**: FR-1~7 구현
- **2026-11-04**: `household.LandingIssued` 계약 생성, 예측 무변경
- **2026-11-03**: `savings.ProjectionIssued` 구독 예정, `not_reachable` 추가
- **2026-10-30**: 작성
