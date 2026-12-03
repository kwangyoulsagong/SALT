---
id: SRV-REQ-025
feature: F004
area: srv
kind: API
title: 코치 > 코치 상세 API
priority: critical
labels: [API 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

저장된 추천과 익절 계획, 행동 기록을 한 번에 주는 코치 상세 API 를 정의한다.

저장 추천에는 근거, 성적, 빗나간 사례가 함께 있어야 보여 줄 수 있고, 그 여부를 응답에 싣는다. 추천을 새로 만들지 않는다.

---

## API Specs

모든 경로는 로그인이 필요하고 응답은 `{ success, message, data }` 형식이다.

### GET /api/coach/detail

```json
{ "generatedAt": "2026-12-03T00:00:00.000Z", "staleHours": 2, "regime": "…",
  "recommendation": { "action": "buy", "symbol": "BTC", "assetType": "crypto", "score": 62,
    "renderable": false, "blockedReason": "insufficient_sample" },
  "risks": [], "candidates": [], "exitPlans": [], "behaviorFacts": [], "excluded": [], "disclaimer": "…" }
```

| 필드 | 설명 |
|---|---|
| `generatedAt`, `staleHours` | 저장 추천 생성 시각과 지난 시간. 없으면 `null` |
| `regime` | 시장 국면 |
| `recommendation` | 저장 추천 카드. 없으면 `null` |
| `recommendation.assetType` | `crypto`, `us_stock`, `kr_stock` |
| `recommendation.score`, `scoreNote` | 0~100 점수와 확률이 아니라는 안내 |
| `recommendation.renderable`, `blockedReason` | 보여 줄 수 있는지와 이유 |
| `recommendation.reasons`, `topFactors` | 근거 |
| `recommendation.signalTrackRecord` | 같은 행동의 성적. 표본 0 이면 값이 `null` |
| `recommendation.failureCases` | `{ date, event, outcome, symbol, returnRate }` 최근 3건 |
| `recommendation.explanation` | `{ text, source: "rule" }` |
| `risks`, `candidates` | 위험과 후보. 후보의 `reasons` 는 늘 빈 배열 |
| `exitPlans` | 코인 보유의 익절 계획. 가격과 가격 차이, `basis`(`volatility`, `fixed`) |
| `behaviorFacts` | `{ factCode, params, amountKrw }`. 심한 순 10개 |
| `excluded` | `{ assetType: "kr_stock", reasonCode, progress: { largestGroupSample, requiredSample: 20 } }` |
| `disclaimer` | 면책 문구 |

---

## API Integration

### 1. 보여 주기 판정

위에서부터 처음 걸리는 이유 하나를 준다. 막혀도 상태 코드는 200 이다.

| `blockedReason` | 경우 |
|---|---|
| `reasons_missing` | 근거나 주요 요인 없음 |
| `signal_track_record_missing` | 성적 없음(표본 0) |
| `insufficient_sample` | 표본 20 미만 |
| `failure_cases_missing` | 빗나간 사례 없음 |

### 2. 표시 규칙

| 항목 | 동작 |
|---|---|
| 제외 이유 | 국내 주식 성적 표본이 20 이상이면 `symbol_judgment_only`, 아니면 `insufficient_history` |
| 문장 | `behaviorFacts` 와 추세 보유 조건은 코드만 주고 문장은 화면이 만든다 |
| 부분 실패 | 변동성을 못 읽으면 익절 계획은 고정 비율로 계산한다. 행동 분석이 실패하면 빈 배열 |
| 오래됨 | `staleHours` 로 화면이 경과 표시를 만든다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~9, FR-18, FR-30, FR-55, FR-59, FR-60
- **2026-11-19**: 변동성과 추천 카드를 나란히 읽음(`SRV-REQ-027` FR-30)
- **2026-10-08**: 호환이 깨지는 변경. 제외 이유 `no_realtime_data` 를 `insufficient_history`, `symbol_judgment_only` 로 바꿈
- **2026-09-23**: 처음 구현
- **2026-09-09**: 처음 작성. 기존 경로에 필드를 더하고 새 경로 3개를 두는 계약
