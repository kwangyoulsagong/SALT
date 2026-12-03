---
id: BFF-REQ-059
split_from: BFF-REQ-001
title: AI 코치 > 종목 판단 상세 API 정의 · 연동
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

AI 코치 종목 판단 상세 API의 정의와 연동을 정의한다.

우측 AI 코치 패널과 상세 분석 화면이 한 번의 호출로 단타 · 장기 두 모드의 판단, 과거 성적, 실패 사례, 가격 구간, 뉴스를 받는다.

---

## API Specs

### GET /api/app/ai-coach/detail

- 한 종목의 판단 상세를 돌려준다. 로그인이 필요하다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 아니오 | 없으면 `BTC` |
| `mode` | string | 아니오 | `scalp` · `long_term`. 없으면 서버가 정한다 |

#### Response — 200

```json
{
  "success": true,
  "data": {
    "symbol": "BTC",
    "mode": "scalp",
    "modes": { "scalp": { "assetClass": "crypto", "tier": "reference" }, "longTerm": null },
    "gaugeTrackRecords": [],
    "evidence": { "price": 95000000, "change24h": 1.2, "sentiment": null, "technical": null, "whale": { "buyAmountKRW": 0, "sellAmountKRW": 0, "count": 0 }, "news": [] },
    "riskGuard": { "hasHolding": false, "holdingWeightLimit": 0.6 },
    "preflightDefaults": { "symbol": "BTC", "entryPrice": 95000000, "mode": "scalp" },
    "missingData": [],
    "dataFreshness": { "priceUpdatedAt": null, "sentimentCalculatedAt": null, "indicatorTimestamp": null, "generatedAt": "2026-12-03T01:00:00.000Z" },
    "degradedFields": ["modes.longTerm"],
    "staleSince": null,
    "exchangeFlag": null,
    "disclaimer": "..."
  }
}
```

| 필드 | 설명 |
|---|---|
| `modes.scalp` · `modes.longTerm` | 모드별 판단. 내보낼 수 없으면 `null` |
| `modes.*.judgment` | `action` · `label` · `score` · `scoreNote` · `validity` · `riskLevel` · `headline` · `reasons` · `risks` |
| `modes.*` | `observations` · `trackRecord` · `failureCases` · `caveats` · `history` · `tier` · `tierBasis` · `zone` · `assetClass` (`BFF-REQ-023`, `BFF-REQ-024`) |
| `evidence.news[]` | `id` · `title` · `source` · `url` · `publishedAt`, 최대 3건 |
| `degradedFields` | `news` · `modes.scalp` · `modes.longTerm` |
| `staleSince` | 마지막 판단을 대신 준 경우 그 판단을 받은 시각 |
| `exchangeFlag` | `warning` · `cautions` · `fetchedAt` |
| `disclaimer` | 면책 문구 |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 토큰이 없다 |
| 502 `coach_unavailable` | 면책 문구가 없는 서버 응답 (본문 `message`) |
| 504 `UPSTREAM_TIMEOUT` | 판단 시간 초과이고 대신 줄 값도 없다 |

---

## API Integration

### 1. 요청 조건

| 서버 호출 | 대기 시간 |
|---|---|
| `GET /ai-coach?symbol=&mode=` | 300ms |
| `GET /market-intelligence/:symbol/news?limit=3` | 300ms |

- 두 호출을 동시에 보내고 각각 한 번 다시 시도한다.
- 화면이 요청을 끊으면 서버 요청도 끊는다.

### 2. 응답 → 화면 매핑

| 서버 | 화면 |
|---|---|
| 모드 블록의 판단, 성적, 실패 사례, 꼬리표, 구간 중 하나가 없음 | 그 모드 `null` |
| 실패 사례가 비었는데 결함 꼬리표가 없음 | 그 모드 `null` |
| 투자유의인데 `exchange_warning` 꼬리표가 없음 | BFF가 꼬리표를 더한다. 판단은 그대로 둔다 |
| 모르는 등급 값 | `reference` |

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 뉴스 실패 | 판단은 응답, `news`는 빈 배열, `degradedFields`에 `news` |
| 판단 실패 | 같은 토큰 · 종목 · 모드의 10분 이내 마지막 응답 + `staleSince`. 없으면 오류 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 상세 이 파일
- **2026-11-10**: 판단을 숨기지 않고 꼬리표로 알리도록 바뀜 (`ADR-010`, `BFF-REQ-052`)
- **2026-10-29**: `decisionCards[]`를 `modes`로 바꿈 (`BFF-REQ-023` · `024`)
- **2026-05-25**: 최초 작성 (`BFF-REQ-001`)
