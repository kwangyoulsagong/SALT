---
id: SLICE-F008-HUB-NEIGHBORS-PERF
title: "예측 > 온톨로지 > 이웃 조회 성능 슬라이스"
priority: high
labels: [슬라이스, 예측]
created: 2026-12-02
status: done
revised: 2026-12-03
---

## Summary

허브 자산의 이웃 조회 성능 슬라이스를 정의한다.

`asset:crypto:BTC` 같은 허브의 2홉 이웃 조회가 200ms 안에 끝난다. 함수의 시그니처, 열, 결과는 같다.

---

## 범위

### 산출물

| 대상 | 내용 |
|---|---|
| 함수 | `f_neighbors` · `f_agent_neighbors` 교체. 마이그레이션 `20261202170000_forecast_neighbors_last_hop` (DB-REQ-048) |
| 시험 | 허브 성능 시험을 `f_neighbors` 까지 넓힌다 (FC-REQ-023, FC-REQ-031) |

### 결정

| 항목 | 결정 |
|---|---|
| 구조 | 펼침을 모은 뒤 한 번만 조인한다. 인덱스는 더하지 않는다 |
| 걸음 | 마지막 홉 앞까지만 걷는다 |
| 서버 | 변경과 재기동 없음 |

### 성능 (p95)

| 대상 | 전 | 뒤 |
|---|---|---|
| `f_agent_neighbors` 허브 2홉 | 291ms | 82ms |
| `f_neighbors` 허브 2홉 | 454ms | 83ms |
| `f_neighbors` 허브 3홉 | 2,251ms | 295ms |
| 허브 아닌 2홉 · 3홉 | 1.6 · 30.5ms | 1.3 · 24.3ms |

- 결과 대조: 시작점 40개 × 깊이 0~3 × 시점 2개, 함수마다 320회 차이 0.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FC-REQ-031 · DB-REQ-048 · FC-REQ-023 이 파일
- **2026-12-02**: 신규 · done
