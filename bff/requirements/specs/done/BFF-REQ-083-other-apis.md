---
id: BFF-REQ-083
split_from: BFF-REQ-040
feature: F011
area: bff
kind: API
title: "투자 > 국내 주식 > 다른 API의 국내 지원 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-10-08
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §BFF/API 영향 · §슬라이스 순서 2
---

## Summary

관심 종목, 거래, 판단, 성적표 등 기존 API에 국내 주식이 함께 지나갈 때 더해지는 값을 정의한다.

---

## API Specs

### GET · POST /api/app/watchlist 등 기존 API

- 새 API는 `GET /api/app/coach/mirror/kr-stock`과 `GET /api/app/coach/review/monthly/kr-stock`이다. 나머지는 기존 응답에 값이 더해진다.

**Response — 200**

| API | 더해지는 것 |
|---|---|
| 관심 종목 | `assetType: kr_stock`. 업비트 가격 대신 서버 값 |
| `POST /api/app/coach/trades` | `assetType`과 매매 계획 |
| 보유 요약 | 국내 주식 이름과 로고 |
| 종목 판단 | `assetClass` · `history`, 사유 `insufficient_history` |
| 판정 성적표 | `kr_stock.*` 묶음, `assetClass`, `sampleOrigin`, 사례 `name` · `logoUrl` |
| 크기 계산 | `gapScenarios`, `assumptions.sellTaxRate` |
| `GET /api/app/coach/mirror/kr-stock` | 국내 매매 습관 |
| `GET /api/app/coach/outcomes?assetType=` | `crypto` · `kr_stock` |
| 위험 한도 | `gauges.portfolioVolatility` |
| `GET /api/app/coach/review/monthly/kr-stock` | 국내 월간 돌아보기 |

---

## API Integration

### 1. 요청 조건

- 각 API의 인증과 대기 시간을 따른다. 국내 습관은 8초이고 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 성적 출처가 없음 | `live` |
| 성적 출처를 모름 | `backtest` |
| 변동성 양 끝 중 하나가 없음 | `insufficient_data` |
| 서버 401 · 4xx | 그대로 |

### 3. 조회 동작

- 코인과 국내가 같은 변환을 쓴다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 5xx, 모양이 틀림 | 200 `unavailable` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 국내 주식이 있는 화면 | 관심, 보유, 거래, 판정 |

### 6. 검증

- 코인 응답 모양은 바뀌지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-13 · FR-15~26 이 파일
- **2026-10-26**: FR-20~26
- **2026-10-08**: FR-11~19
