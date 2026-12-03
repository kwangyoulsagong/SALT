---
id: BFF-REQ-040
feature: F011
area: bff
kind: API
title: "투자 > 국내 주식 > 시세 표 · 검색 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-10-08
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §BFF/API 영향 · §슬라이스 순서 2
---

## Summary

국내 주식 탭의 장 상태, 종목 표, 종목 검색 API를 정의한다.

표는 코인 시세 표와 같은 정렬과 기간 필터를 쓰고, 한 줄에 현재가, 등락, 거래대금, 상하한가, 상태 칩을 보여 준다.

---

## API Specs

### GET /api/app/market/kr/session

- 장 상태와 시세 공급 상태를 읽는다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `session` | string | 장 구간 |
| `now` · `lastCloseAt` · `nextOpenAt` | string \| null | 시각 |
| `calendarKnown` · `holidayName` | boolean · string \| null | 개장일 달력 확인 여부와 휴장 이름 |
| `provider` | object | `status` `ok`·`degraded`, `since`, `lastSuccessAt`, `realtime { state, lastTickAt }` |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |

### GET /api/app/market/kr/overview

- 종목 표를 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `limit` | integer | - | 1~100, 기본 50 |
| `offset` | integer | - | 0 이상 |
| `sort` | string | - | `all` \| `trade_value` \| `change` \| `price` \| `name` |
| `order` | string | - | `asc` \| `desc` |
| `period` | string | - | `realtime` \| `1d` \| `7d` \| `1m` \| `3m` \| `6m` \| `1y` |

**Response — 200**

```json
{ "success": true, "data": { "status": "ok", "session": {}, "items": [], "nextOffset": null } }
```

**items[]**

| 필드 | 타입 | 설명 |
|---|---|---|
| `code` · `name` · `market` | string | `KOSPI` \| `KOSDAQ` |
| `price` · `change` · `changeRate` | number | 현재가와 전일 대비 |
| `volume` | string | 큰 수라 문자열 |
| `tradeValue` · `marketCap` · `basePrice` · `upperLimit` · `lowerLimit` | number \| null | 시세 |
| `openPrice` · `highPrice` · `lowPrice` | number \| null | 당일 값. 장 전엔 `null` |
| `limitState` | `upper` \| `lower` \| null | 상한가, 하한가 |
| `status` · `isHalted` | string[] · boolean | 상태 칩, 거래정지 |
| `vi` · `lastTradeAt` | object \| null · string \| null | VI 발동, 값이 멈췄을 때 마지막 체결 시각 |
| `feed` | `realtime` \| `poll_1m` \| `stale` | 시세 방식 |
| `afterHours` | object \| null | `price`, `change`, `changeRate`, `volume`, `at` |
| `logoUrl` · `priceUpdatedAt` | string \| null · string | 로고, 갱신 시각 |
| `periodChange` · `moveCard` | number \| null · boolean | 고른 기간 등락률, `왜 움직였나` 카드 여부 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 범위나 값이 틀림 |

### GET /api/app/market/kr/search

- 종목을 찾는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `q` | string | 예 | 2~30자 |

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `items[]` | array | `code`, `name`, `market`, `inUniverse` |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | `q` 길이 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다(게스트 가능). 0.8초까지 기다리고 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 장 상태나 시세 상태를 모름 | 모양이 틀린 것으로 본다 |
| 모르는 배지 | 버린다 |
| 로고, 휴장 이름, 시간외 값이 없는 옛 응답 | `null` |

### 3. 조회 동작

- BFF는 계산하지도 캐시하지도 않는다. 화면을 떠나면 서버 요청도 끊는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 400, 401, 404 | 그대로 |
| 503 `KR_STOCK_DISABLED` | 200 `disabled`. 화면은 탭을 숨긴다 |
| 그 밖의 5xx, 시간 초과, 모양이 틀림 | 200 `unavailable`. 0원 표를 주지 않는다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 국내 주식 화면 | 표와 상세 |

### 6. 검증

- 서버 필드 이름을 그대로 쓴다.

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 국내 주식 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~5 · FR-11 · FR-14 이 파일 · 상세 FR-12 · FR-29 · FR-30 BFF-REQ-080 · FR-27 · FR-28 BFF-REQ-081 · FR-6~10 BFF-REQ-082 · FR-13 · FR-15~26 BFF-REQ-083
- **2026-11-20**: 등락 이름표를 전일 대비와 당일로 바로잡음
- **2026-11-12**: 국내 소식에 `tag` 추가
- **2026-11-10**: 사람과 게스트 모두 조회, 중계 상한을 따로(`ADR-011`)
- **2026-11-09**: `moveCard`, 시황 본문(`BFF-REQ-053`)
- **2026-11-06**: 시장 상태 칩, `vi`, `lastTradeAt`, `marketActions`(`BFF-REQ-051`)
- **2026-11-05**: 서버 401을 `KR_STOCK_AUTH_REQUIRED` 한 코드로
- **2026-11-02**: 요약(`BFF-REQ-044`), 일정(`BFF-REQ-043`) 추가
- **2026-10-27**: 호가와 시간외 값(FR-29 · FR-30)
- **2026-10-26**: 지수, 투자자, 국내 습관과 월간 돌아보기(FR-20~28)
- **2026-10-08**: 초판. 관련: `SRV-REQ-040` · `FE-REQ-041` · FEATURE-011 · `ADR-011`
