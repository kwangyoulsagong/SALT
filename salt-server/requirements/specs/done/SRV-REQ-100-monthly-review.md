---
id: SRV-REQ-100
split_from: SRV-REQ-038
feature: F009
area: server
kind: API
title: 코치 > 월간 복기 API
priority: high
labels: [API 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

끝난 달의 거래를 한 번 정리해 보여 주는 월간 복기 API 를 정의한다.

끝난 달만 만들고 한 번 만들면 고치지 않는다. 코인과 국내 주식이 따로 있다.

---

## API Specs

모든 경로는 `/api/coach` 아래이고 로그인이 필요하다. 응답은 `{ success, message, data }` 형식이다. 금액(`*Krw`)은 원 정수, 비율(`*Rate`, `*Weight`)은 소수(0.28 = 28%), 수량은 소수 8자리다.

### GET /api/coach/review/monthly, GET /api/coach/review/monthly/kr-stock

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `month` | X | `YYYY-MM`. 없으면 지난달(KST) |

| 필드 | 설명 |
|---|---|
| `assetType`, `month`, `status`, `availableMonths` | 대상과 볼 수 있는 달 |
| `review` | 없으면 `null` |
| `review.activity`, `adherence`, `disposition`, `benchmark` | 거래 수, 준수율, 처분 효과, 보유 비교 |
| `review.turnover` | 대금 ÷ 2 ÷ 월말 평가금 |
| `review.tagCosts`, `topMistake` | 태그 비용과 가장 비쌌던 실수 |
| `review.ipsDeviation` | 예산과 종목 상한을 벗어난 일수, `scope` |
| `review.brier` | 그달 만기 예측 채점. 국내는 종목 이름 포함 |
| `review.oneThing` | 이번 달 한 가지. 금액 없는 정해진 문장 |

---

## API Integration

### 1. 만들기

| 항목 | 동작 |
|---|---|
| 시점 | 매일 06:40 과 기동 때 지난달 것을 채운다. 없으면 첫 조회가 만든다 |
| 보유 비교 | 구간 전날 보유가 출발점 |
| 예산 이탈 | 지금 설정 기준. 비율 예산은 월초 평가금 대비 |
| 국내 | KST 시각과 거래일 기준 |
| 두 자산군 | 코인과 국내 거래가 다 있는 달의 예산 이탈은 합산한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10. 국내 확장은 `SRV-REQ-040` FR-48
- **2026-11-10**: 국내 복기의 소유자 제한 제거(`ADR-011`)
- **2026-10-26**: 국내 복기와 두 자산군 합산 추가
- **2026-09-27**: 처음 구현
