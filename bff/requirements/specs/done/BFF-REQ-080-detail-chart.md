---
id: BFF-REQ-080
split_from: BFF-REQ-040
feature: F011
area: bff
kind: API
title: "투자 > 국내 주식 > 상세 · 차트 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-10-08
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §BFF/API 영향 · §슬라이스 순서 2
---

## Summary

국내 종목 상세 머리와 차트 API를 정의한다.

상세는 현재가, 상하한가, PER, PBR, 52주 범위, 외국인 비율, 호가 단위를 주고, 차트는 일봉이나 5분봉을 준다.

---

## API Specs

### GET /api/app/market/kr/:code

- 종목 상세를 읽는다.

**Path Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `code` | string | 예 | 영문 대문자와 숫자 6자리. 소문자는 대문자로 |

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `session` · `quote` | object | 장 상태와 시세(`BFF-REQ-040`) |
| `detail` | object | `per`, `pbr`, `eps`, `bps`, `week52High`, `week52Low`, `foreignRate`, `tickSize` |
| `marketActions` | array | 시장 조치 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 종목 코드 형식. 서버를 부르지 않는다 |
| 404 | 없는 종목 |

### GET /api/app/market/kr/:code/chart

- 봉을 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `period` | `1d` \| `5m` | - | 기본 `1d` |
| `count` | integer | - | 1~500, 기본 120 |

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `period` | string | 봉 종류 |
| `candles[]` | array | `timestamp`, `open`, `high`, `low`, `close`, `volume` |
| `coverage` | object | `from`, `to`, `tradingDays` |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 코드, `period`, `count` 형식 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다(게스트 가능). 상세는 0.8초, 차트는 1.5초까지 기다리고 한 번 다시 시도한다.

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

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 · FR-12 · FR-30 이 파일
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
