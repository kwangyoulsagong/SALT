---
id: BFF-REQ-114
split_from: BFF-REQ-027
feature: F006
area: bff
kind: FUNC
title: "투자 > 포지션 > 요약 · 흐름 기능 정의"
priority: critical
labels: [기능 정의, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

포지션 화면의 요약, 4축 레이더, 평가 금액 흐름을 정의한다.

레이더 축은 `concentration` · `volatility` · `drawdown` · `news`다.

---

## Feature Description

### 요약

| 항목 | 동작 |
|---|---|
| API | `GET /api/app/portfolio/position` |
| 값 | 총 평가액, 평가 손익, 투자 금액, 보유 수, 최대 비중 종목, 30일 수익률 |
| 축 | `value`, `limit`, `breached`를 그대로. BFF가 상한을 판정하지 않는다 |
| 원천 하나 실패 | 그 축만 `null`과 `degraded` |

---

### 흐름

| 항목 | 동작 |
|---|---|
| API | `GET /api/app/portfolio/position/flow?range=` |
| 기간 | `1w` · `1m` · `3m` · `1y`. 그 밖 400 `INVALID_RANGE` |
| 값 | 날짜별 평가액, 최대 낙폭, 기간 수익률 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-70~73 이 파일
- **2026-11-20**: 홈 미리보기용 대기 시간 인자
- **2026-11-18**: 서버 개요 한 경로를 읽는다
