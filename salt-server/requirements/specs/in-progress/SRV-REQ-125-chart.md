---
id: SRV-REQ-125
split_from: SRV-REQ-008
feature: F000
area: srv
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md, pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
title: "투자 > 차트 기간 · 보유 요약 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

차트 기간 값의 검사와 홈의 보유 요약을 정의한다.

차트는 `minute`, `day`, `week` 를 받고, 보유 요약은 종목별 평가금액과 손익률을 원화로 보여 준다.

---

## Feature Description

### 차트 기간

| 값 | 결과 |
|---|---|
| `minute`, `day` | 분봉, 일봉 |
| `week` | 주봉. `date` 는 그 주 월요일(한국 시간) |
| `month` | 422 |
| 그 밖(`miniute` 포함) | 422. 조용히 기본값으로 바꾸지 않는다 |

---

### 보유 요약

| 항목 | 동작 |
|---|---|
| 값 | 종목, 평가금액, 손익률, 자산 종류 |
| 합산 | 원화 |
| 환율 | `fxRateUsed`, `fxBasisCode` 필드가 있고 지금은 `null` |
| 조회 | 읽기 전용 조회 |
| 시세 반영 | 내부 경로 `POST /api/portfolio/internal/update-prices` 는 코인 보유만 갱신한다. 국내 주식 보유는 저장 시세로 평가한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-008 의 Changelog 에 대응표가 있다
