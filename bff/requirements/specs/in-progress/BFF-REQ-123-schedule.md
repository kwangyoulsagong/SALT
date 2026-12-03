---
id: BFF-REQ-123
split_from: BFF-REQ-043
feature: F008
area: bff
kind: API
title: "투자 > 국내 주식 > 시장 일정 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
---

## Summary

다가오는 국내 시장 일정을 읽는 API를 정의한다.

예: `물가 발표 2일 뒤`. 공개 일정이라 소유자가 아니어도 읽는다. 웹은 요약 응답의 `schedule`을 쓰고 이 API는 다른 화면용이다.

---

## API Specs

### GET /api/app/market/kr/schedule

- 국내 일정을 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `days` | integer | - | 1~35, 기본 14 |

**Response — 200**

```json
{ "success": true, "data": { "status": "ok", "days": 14, "items": [{ "kind": "kr_cpi", "eventAt": "2026-12-04T00:00:00.000Z", "daysUntil": 1 }] } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `items[].kind` | string | `kr_bok_rate` \| `kr_cpi` \| `kr_trade` \| `kr_quad_expiry` |
| `daysUntil` | integer | 남은 날 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | `days` 범위 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. 0.8초와 한 번 재시도.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 모르는 종류, 깨진 줄 | 버린다 |

### 3. 조회 동작

- 캐시하지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 503 `KR_STOCK_DISABLED` | 200 `disabled` |
| 그 밖의 5xx | 200 `unavailable`. 화면이 줄을 숨긴다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 웹 | 지금 직접 부르지 않는다 |

### 6. 검증

- `/schedule` 경로는 `/:code`보다 먼저 연결한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 이 파일
- **2026-11-02**: 웹이 요약 응답 `schedule`을 쓰기 시작
- **2026-11-02**: 구현
