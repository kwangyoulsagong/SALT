---
id: BFF-REQ-043
feature: F008
area: bff
kind: API
title: "투자 > 국내 주식 > 주요 사건 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
---

## Summary

국내 종목의 주요 사건(금리 결정, 물가, 무역, 만기, 실적)을 읽는 API를 정의한다.

실적은 발표가 확정되면 확정 일정을, 아니면 예상 기간과 과거 적중 수를 보여 준다.

---

## API Specs

### GET /api/app/coach/events

- 국내 종목 코드를 그대로 서버에 넘긴다. 소유자만 볼 수 있다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 국내 종목 코드 |

**Response — 200**

```json
{ "success": true, "data": { "status": "ok", "events": [{ "kind": "kr_bok_rate", "scope": "market", "region": "kr" }],
  "earnings": { "periodEnd": "2026-09-30", "annual": false, "confirmed": null,
    "expected": { "from": "2026-10-28", "to": "2026-11-05", "sample": 12, "hits": 9, "judged": 11, "misses": [], "deadline": "2026-11-16" },
    "blockedReason": null, "horizons": [], "asOf": "2026-10-01" } } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `scope` · `region` | string | 옛 응답은 `market` · `us` |
| `kind` | string | 코드 그대로. 문장은 화면이 만든다 |
| `earnings` | object \| null | 코인과 옛 응답은 `null` |
| `earnings.confirmed` | object \| null | `at`, `timeKnown`, `source`(`ir` \| `preview`) |
| `earnings.expected` | object \| null | 예상 기간, 표본, 적중, 빗나간 사례 최근 3건 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 종목 형식 |
| 404 | 소유자가 아님 |

---

## API Integration

### 1. 요청 조건

- 대기 시간과 오류 규칙은 `BFF-REQ-037`을 따른다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 예상 기간 날짜 모양이 틀리거나 시작이 끝보다 늦음 | 기간을 빼고 `contract_incomplete` |
| 판정 수가 0이거나 적중이 판정보다 많음 | 위와 같음 |
| 확정 일정이 있음 | 예상 기간을 싣지 않는다 |

### 3. 조회 동작

- 판정하거나 계산하지 않는다. 캐시하지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 404, 503 | 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 국내 종목 상세 | 주요 사건 |

### 6. 검증

- 국내 줄, 시장과 종목 범위, 예상 기간 있음과 없음, 확정, 깨진 기간, 옛 응답, 503을 시험한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · FR-2 · FR-4 이 파일 · FR-3 BFF-REQ-123
- **2026-11-17**: `earnings`와 `kr_earnings` · `kr_ir`(FR-2 · FR-4)
- **2026-11-10**: F018 주석 정정
- **2026-11-02**: 1단계 구현, in-progress
- **2026-10-30**: 신규. 관련: `BFF-REQ-037` · `SRV-REQ-041` FR-4 · `FE-REQ-046`
