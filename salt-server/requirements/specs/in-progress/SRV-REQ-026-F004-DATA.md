---
id: SRV-REQ-026
feature: F004
area: srv
kind: DATA
title: "코치 > 서버 구조 > 컨텍스트 경계 구조 정의"
priority: critical
labels: [구조 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

`coach` 컨텍스트의 층과 다른 컨텍스트를 읽는 경계를 정의한다.

옛 코치 모듈 다섯을 `coach` 하나에 두고, 기존 HTTP 경로는 그대로 쓴다.

---

## Requirements

### 층

| 항목 | 기준 |
|---|---|
| 층 | `domain`, `application`, `infrastructure`, `presentation` |
| `domain` | Prisma, express, axios를 import하지 않는다 |
| `infrastructure` | 저장소 클래스를 밖으로 내보내지 않는다 |
| 다른 컨텍스트 | 어댑터로만 부른다. 어댑터 이름은 가져오는 것을 말한다 |
| 거래 입력 | `portfolio`의 `PortfolioTransaction`. `ledger` 컨텍스트는 없다 |

### 유지하는 경로

| 경로 |
|---|
| `/api/ai-coach` |
| `/api/profit-plan` |
| `/api/signal-performance` |
| `/api/trade-preflight` |
| `/api/behavior-coach` |
| `/api/coach` |

### 저장값 읽기

| 항목 | 기준 |
|---|---|
| 조건에 쓰는 값 | 칼럼으로 읽는다. `payload` JSON 조건 0건 |
| `payload` | 화면에 보일 값만 |
| `Float` 칼럼 | `Decimal`로 바꿔 계산한다 |
| 관심 종목 조회 | `coach`를 부르지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~6, FR-40~42, FR-60~62, FR-80 이 파일 · FR-10~20, FR-73~75 `SRV-REQ-026-02` · FR-50~56, FR-70~72, FR-76~79 `SRV-REQ-026-03` · FR-30~36(성적표 N+1)은 추천 기록 원장 집계로 대체
  - 관련: `ADR-002`, `ADR-010`, `DB-REQ-017`, `DB-REQ-020`, `FEATURE-000`, `FEATURE-017`, `SRV-REQ-006`, `SRV-REQ-022`, `SRV-REQ-024`, `SRV-REQ-025`
- **2026-11-10**: F017 v2 단계 1 / v2 대체 표시
- **2026-10-29**: 전수 조사
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영
