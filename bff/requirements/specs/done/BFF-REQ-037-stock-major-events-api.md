---
id: BFF-REQ-037
feature: F008
area: bff
kind: API
title: "투자 > 종목 > 주요 사건 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
---

## Summary

종목 화면의 주요 사건(금리 결정, 물가 발표 등)과 과거 가격 반응을 읽는 API를 정의한다.

사건마다 1일, 5일, 20일 뒤 가격이 과거에 어떻게 움직였는지 범위와 빗나간 사례를 보여 준다. 소유자만 볼 수 있다.

---

## API Specs

### GET /api/app/coach/events

- 종목의 주요 사건을 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 종목. 대문자로 바꾼다 |

**Response — 200**

```json
{ "success": true, "data": { "status": "ok", "symbol": "BTC", "label": "...", "disclaimer": "...",
  "events": [{ "kind": "fomc", "scope": "market", "region": "us", "eventAt": "2026-12-16T19:00:00.000Z", "announcedAt": "2026-06-01T00:00:00.000Z",
    "horizons": [{ "horizonDays": 1, "renderable": false, "blockedReason": "contract_incomplete" }] }],
  "earnings": null } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` | `ok` \| `unavailable` | 결과 |
| `events[].kind` | string | `fomc` \| `cpi` \| `jobs` \| `kr_bok_rate` \| `kr_cpi` \| `kr_trade` \| `kr_quad_expiry` \| `kr_earnings` \| `kr_ir` |
| `scope` | `market` \| `symbol` | 범위 |
| `region` | `us` \| `kr` | 나라 |
| `earnings` | object \| null | 국내 실적 예상(`BFF-REQ-043`) |

**horizons[]**

| 필드 | 타입 | 설명 |
|---|---|---|
| `horizonDays` | number | 1, 5, 20 세 개가 항상 온다 |
| `renderable` | boolean | `false`면 `blockedReason`만 있다 |
| `sample` · `asOf` | number · string | 표본 수와 기준일 |
| `range` | object | `q05` · `q25` · `q50` · `q75` · `q95` |
| `upRate` · `moveRatio` | number | 오른 비율, 평소 대비 움직임 |
| `baseline` | object | `q05` · `q50` · `q95` |
| `preReturn5dMedian` | number \| null | 발표 전 5일 중간값 |
| `misses` · `recent` | array | 빗나간 사례와 최근 사례 |
| `claim` | object \| null | `BFF-REQ-042` |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 종목 형식이 아님 |
| 404 | 소유자가 아님 |

---

## API Integration

### 1. 요청 조건

- 서버 `GET /coach/events`를 0.8초까지 기다리고 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 과거 근거 중 하나라도 없음 | 그 기간을 `contract_incomplete`로 막는다 |
| 모르는 사건 종류 | 버린다 |
| 서버가 막은 기간 | BFF가 열지 않는다 |

### 3. 조회 동작

- 화면을 떠나면 서버 요청도 끊는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 4xx | 그대로. 404를 `잠시 후 다시`로 바꾸지 않는다 |
| 5xx, 시간 초과, 모양이 틀림 | 200 `{ status: "unavailable" }` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 종목 상세 | 주요 사건 영역 |

### 6. 검증

- 소유자가 아니면 404다.

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 코치 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-8 이 파일 · FR-9 BFF-REQ-074 · FR-1~7 은 없어진 API(Changelog)
- **2026-11-17**: 사건에 `kr_earnings` · `kr_ir`와 `earnings` 추가(`BFF-REQ-043` FR-2)
- **2026-11-13**: 시나리오 조회 삭제, 패널 응답으로(`BFF-REQ-052`)
- **2026-11-12**: 주간 변동 범위 API(`/api/app/coach/forecast`) 삭제
- **2026-11-11**: 해설 스트림 중계 은퇴(FR-6)
- **2026-11-02**: 국내 일정 종류와 `scope` · `region` 추가
- **2026-09-27**: 쏠림 신호 추가(FR-9). 관련: `SRV-REQ-037` · `FE-REQ-064` · `ADR-003`
