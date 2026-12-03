---
id: SRV-REQ-023
feature: F003
area: srv
kind: PERF
title: "플랜 > 밸류에이션 밴드 적립 > 응답 시간 성능 정의"
priority: medium
labels: [성능 정의, 플랜]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

적립 플랜 조회와 저장의 응답 시간 예산을 정의한다.

지표와 밴드는 예측 배치가 미리 계산하므로, 요청 안에서는 외부 호출도 밴드 계산도 하지 않는다.

---

## Requirements

### 응답 시간 예산

| 작업 | 예산 | 실측 |
|---|---|---|
| `GET /api/plan/weekly` | 250ms | p50 1.3ms, p95 2.9ms, 쿼리 5 |
| `GET /api/plan/settings` | 30ms | p95 0.7ms |
| `PATCH /api/plan/settings` | 100ms(첫 저장은 150ms) | p95 7.1ms, 쿼리 6 |
| `GET /api/plan/monthly-summary` | 50ms | p95 1.0ms, 쿼리 2 |
| `POST /api/plan/weekly/complete` | 100ms | p95 5.0ms, 쿼리 3 |

- 첫 저장은 따로 재지 않았고 반복 저장 값으로 대신했다.
- 250ms를 넘으면 미리 계산한 값을 읽는 전제가 깨진 것이므로 원인을 찾는다.

### 요청 안에서 하지 않는 것

| 항목 | 기준 |
|---|---|
| 외부 지표 API 호출 | 0건 |
| 밴드 계산 | 0건. 예측 뷰를 읽는다 |
| 자산별 최신값 | 뷰 한 번으로 읽는다(N+1 없음) |
| 김프 | 예측 배치가 저장한 값을 읽는다. 없거나 오래되면 `null`이고 금액은 그대로 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4, FR-14 이 파일 · FR-23, FR-24, FR-27, FR-28, FR-30~33, FR-40, FR-41, FR-50~52, FR-60, FR-62, FR-63 `SRV-REQ-023-02` · 대체 FR-5, FR-10~13, FR-15, FR-20~22, FR-25, FR-26, FR-42, FR-61
  - 관련: `DB-REQ-013`, `DB-REQ-016`, `FC-REQ-029`, `SRV-REQ-020`, `SRV-REQ-021`, `SRV-REQ-022`, `SRV-REQ-024`
- **2026-11-19**: FR 대조 정리
- **2026-10-29**: 전수 조사
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영
