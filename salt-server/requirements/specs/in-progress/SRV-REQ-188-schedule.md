---
id: SRV-REQ-188
split_from: SRV-REQ-041
feature: F008
area: server
kind: API
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
title: "시장 > 국내 시장 일정 API 정의"
priority: high
labels: [API 정의, API 연동, 코치]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

앞으로의 국내 시장 일정(날짜와 종류)을 주는 API를 정의한다.

며칠 안의 일정이 가까운 순서로 오고, 과거 반응은 싣지 않아 소유자가 아니어도 본다.

---

## API Specs

### GET /api/market/kr/schedule

- 앞으로 N일의 국내 시장 일정. 국내 주식 기능(KIS 키)이 꺼져 있어도 동작한다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `days` | number | X | 1~35. 기본 14 |

#### Response — 200

```json
{ "days": 14, "items": [ { "kind": "kr_cpi", "eventAt": "2026-12-08T23:00:00.000Z", "daysUntil": 6 } ] }
```

| 필드 | 설명 |
|---|---|
| `kind` | `kr_bok_rate`, `kr_cpi`, `kr_trade`, `kr_quad_expiry` |
| `daysUntil` | 한국 달력 날짜 차이. 0 은 오늘 |

- 지난 일정과 종목 사건은 뺀다.

#### Error

| 코드 | 경우 |
|---|---|
| 503 `MARKET_SCHEDULE_UNAVAILABLE` | 예측 DB 를 읽을 수 없음 |

---

## API Integration

### 1. 요청 조건

- 로그인 검사 외에 소유자 검사는 없다.

### 2. 응답 → 화면 매핑

| 값 | 화면 |
|---|---|
| `items` | 국내 요약 띠의 다가오는 일정(최대 3건, 창 35일). 웹은 요약 응답에 담긴 값을 쓴다 |

### 3. 조회 동작

- `forecast.v_upcoming_event` 뷰를 한 번 읽는다(`DB-REQ-034`). 100ms 이내.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 503 | 화면이 일정 줄을 숨긴다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 예측 | 일정은 예측 배치가 만든다(`FC-REQ-021`) |

### 6. 검증

- 응답에 반응 분포가 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-041 의 Changelog 에 대응표가 있다
