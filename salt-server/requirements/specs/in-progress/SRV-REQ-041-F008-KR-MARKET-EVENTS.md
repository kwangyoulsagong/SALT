---
id: SRV-REQ-041
feature: F008
area: server
kind: API
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
title: "코치 > 종목 주요 사건 API 정의"
priority: high
labels: [API 정의, API 연동, 코치]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

종목의 앞으로의 사건과 과거 반응, 다음 실적 발표를 주는 API를 정의한다.

코인에는 미국 거시 일정이, 국내 종목에는 국내 일정, 종목 사건, 미국 거시 일정이 온다. 과거 반응은 전망이라 소유자만 본다.

---

## API Specs

### GET /api/coach/events

- 종목의 다가오는 사건과 실적 블록을 준다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 코인 심볼 또는 국내 6자리 코드 |

#### Response — 200

```json
{
  "symbol": "005930",
  "events": [
    { "kind": "kr_bok_rate", "scope": "market", "region": "kr", "eventAt": "2026-12-10T01:00:00.000Z", "announcedAt": "2026-01-05T00:00:00.000Z", "source": "bok", "horizons": [] }
  ],
  "label": "주요 사건 (호재 · 악재 판정 아님)",
  "disclaimer": "과거 같은 일정 뒤 가격이 움직인 분포입니다. 이번에도 같다는 뜻이 아니며 투자 판단과 손실 책임은 본인에게 있습니다.",
  "earnings": {
    "periodEnd": "2026-09-30",
    "annual": false,
    "confirmed": null,
    "expected": { "from": "2027-01-28", "to": "2027-02-14", "sample": 8, "hits": 6, "judged": 7, "misses": [], "deadline": "2027-03-31" },
    "blockedReason": null,
    "horizons": []
  }
}
```

| 필드 | 설명 |
|---|---|
| `events[].kind` | `fomc`, `cpi`, `jobs`, `kr_bok_rate`, `kr_cpi`, `kr_trade`, `kr_quad_expiry`, `kr_earnings`, `kr_ir` |
| `events[].scope` | `market`, `symbol` |
| `events[].region` | `us`, `kr` |
| `events[].horizons` | 표본, 분포와 평소 분포, 빗나간 때가 모두 있어야 싣는다. 표본 10 이상. 금액과 문장은 없다 |
| `earnings` | 코인이나 자료가 없으면 `null` |
| `earnings.confirmed` | `{ at, timeKnown, source: "ir" | "preview" }`. 아직 안 지난 확정 일정이 있으면 `expected` 는 없다 |
| `earnings.expected` | 예상 창 `{ from, to, sample, hits, judged, misses[], deadline }` |
| `earnings.blockedReason` | 창 끝이 지났으면 `window_past`. 그 밖의 값은 `insufficient_sample`, `not_judged`, `window_passed`. 표본이 5 미만이면 창도 싣지 않는다 |
| `earnings.horizons` | 실적 발표 뒤 반응. 사건 반응과 같은 조건 |

- 1, 5, 20 거래일 반응을 싣고, 조건이 모자란 기간은 이유만 온다.
- 종목 사건이 시장 일정보다 먼저, 같은 범위 안에서는 시각순이다.
- 목록에 없는 종류는 버린다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 심볼 형식 오류 |
| 401 | 로그인하지 않음 |
| 404 | 전망 소유자가 아님(`ADR-003`) |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하고 전망 소유자만 받는다.
- 국내 종목은 두 전망 키(`KRW-` 붙은 것과 맨 코드)를 다 묻고 걸린 키로 자산 종류를 안다.

### 2. 응답 → 화면 매핑

| 값 | 화면 |
|---|---|
| `events` | 사건 카드. 종류 이름은 프론트가 번역한다(`FE-REQ-046`) |
| `earnings` | 실적 일정과 예상 창 |

### 3. 조회 동작

| 항목 | 내용 |
|---|---|
| 읽기 | 뷰 조회. 100ms 이내, 실측 p95 11ms |
| 문서 | Swagger 에 응답 필드가 있다 |

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 사건 없음 | `events: []` |
| 코인 · 자료 없음 | `earnings: null` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| BFF | 새 필드를 그대로 전달(`BFF-REQ-043`) |

### 6. 검증

- 금액과 문장이 응답에 없다.
- 일정 요약 문장(LLM)과 일정 알림은 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 · 6 · 7 이 파일 · FR-5 · 6 SRV-REQ-041-02 · FR-8~10 SRV-REQ-041-03
- **2026-11-17**: 2단계 구현: `earnings` 블록, 실적 공시 · 일정 수집, export 뷰. 원문 영구 실패 재시도 고침(`F008-slice24-kr-market-events-slice`). 표본 하한 8에서 5로, 예상 창은 행이 아니라 `earnings` 로(`FC-REQ-021`)
- **2026-11-10**: 국내 소유자 판정 삭제(`ADR-011`, `F018-public-market-guest-slice`)
- **2026-11-02**: 1단계 구현, 국내 요약이 일정 재사용(`F011-kr-market-summary-slice`, `SRV-REQ-037`)
- **2026-10-30**: 처음 씀(`FEATURE-008`)
- 참조: `DB-REQ-034`, `FC-REQ-026`
