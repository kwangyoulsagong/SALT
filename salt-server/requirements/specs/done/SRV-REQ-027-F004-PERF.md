---
id: SRV-REQ-027
feature: F004
area: srv
kind: PERF
title: "코치 > 조회 API 성능 정의"
priority: critical
labels: [성능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 조회 API 의 응답 시간 예산, 조립 방식, 응답 크기 상한을 정의한다.

코치 상세는 추천, 성적표, 실패 이력, 익절, 행동, 후보 여섯 가지를 한꺼번에 읽어 400ms 안에 답하고, 하나가 실패해도 나머지는 내려간다.

---

## Requirements

### 응답 시간

| API | 예산 | 측정 p95 |
|---|---|---|
| `GET /api/ai-coach` | 50ms | 0.8ms |
| `GET /api/coach/detail` | 400ms | 서버 5.0ms, BFF 9.1ms |
| `GET /api/signal-performance` | 300ms | 1.8ms |
| `GET /api/coach/scoreboard` | 300ms | 26.8ms |
| `GET /api/profit-plan` | 150ms | |
| `GET /api/behavior-coach` | 200ms | |
| `POST /api/trade-preflight` | 100ms | |
| `POST /api/ai-coach/feedback` | 50ms | |

---

### 성적표

| 항목 | 기준 |
|---|---|
| 데이터 | 추천 스냅샷 원장을 데이터베이스에서 집계한다. 추천 건마다 가격을 다시 읽지 않는다 |
| 쿼리 수 | 측정값 6 (원장 집계 1, 건수 4, 최근 사례 1) |

---

### 코치 상세 조립

| 항목 | 기준 |
|---|---|
| 조회 | 소스를 병렬로 읽는다. `await` 를 이어 붙이지 않는다 |
| 일부 실패 | 실패한 소스의 필드만 `null` 로 두고 나머지는 응답한다 |
| 쿼리 수 | 15개 이하. 측정값 11 |

---

### 응답 크기

| 항목 | 상한 |
|---|---|
| 저장 데이터 | `payload` 전체를 싣지 않고 필요한 필드만 보낸다 |
| 성적표 사례 | 20건 |
| 실패 이력 | 3건 |
| 후보 | 3개 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-4, FR-6, FR-30, FR-31, FR-33, FR-50~53 이 파일 · FR-10, FR-20~24, FR-43 SRV-REQ-027-02 · FR-32, FR-70~72, FR-74, FR-76 SRV-REQ-027-03 · FR-60~63, FR-77 SRV-REQ-027-04 · FR-2, 3, 5, 11~17, 34, 40~42, 44, 73, 75 는 대체되거나 필요 없어 본문에서 뺌
  - 대체 내용: 성적표 N+1 은 원장 집계로(`SRV-REQ-024` FR-176), 요청 경로 해설 LLM 은 저장본 읽기로(`SRV-REQ-053`), 해설 `explain` 경로 삭제, `DB-REQ-020` FR-70 · 72 는 FR-70 · 73 으로 합침
- **2026-11-19**: 실측 후 완료. 쿼리 수 상한(FR-4, FR-70) 정정
- **2026-11-10**: FR-32 를 `FEATURE-017` v2, `ADR-010` v2 로 대체
- **2026-09-21**: 종목 판단 경로 FR-70~77 추가
- **2026-09-09**: 신규
