---
id: SRV-REQ-153
split_from: SRV-REQ-025
feature: F004
area: srv
kind: API
title: 코치 > 종목 판단 API
priority: critical
labels: [API 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 하나의 단타와 장기 판단, 성적, 가격 구간을 주는 API 를 정의한다.

판단은 숨기지 않는다. 재료나 성적이 모자라면 꼬리표를 붙인다. 신뢰도 수치와 목표가, 확률은 없다. 관심 종목 응답에는 판단 필드를 넣지 않는다.

---

## API Specs

모든 경로는 로그인이 필요하고 응답은 `{ success, message, data }` 형식이다.

### GET /api/ai-coach

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `symbol` | O | 종목(20자 이하). 없으면 저장 추천을 준다 |
| `mode` | X | `scalp`, `long_term` |
| `preview` | X | `true` 면 홈 요약용 |

```json
{ "symbol": "BTC", "mode": "scalp", "preview": false, "headline": "…",
  "modes": { "scalp": { "judgment": { "action": "wait", "score": 51, "validity": { "code": "scalp_24h" } },
      "caveats": [], "zone": { "kind": "unavailable", "reasonCode": "insufficient_price_history" } },
    "longTerm": { } },
  "gaugeTrackRecords": [], "disclaimer": "…" }
```

| 필드 | 설명 |
|---|---|
| `modes.scalp`, `modes.longTerm` | 늘 둘 다 준다 |
| `judgment` | `action`(`review_short_opportunity`, `review_accumulation`, `wait`, `avoid`), `label`, `score`, `scoreNote`, `validity.code`, `riskLevel`, `headline`, `reasons`, `risks` |
| `signalType`, `assetClass` | 성적을 세는 유형과 자산군 |
| `observations` | 판단에 쓴 값. 문턱에 가까운 순 |
| `caveats` | 꼬리표 배열 |
| `trackRecord` | `sampleOrigin`, `sample`, `winRate`, `avgReturn`, `worstObservedReturn`, `lowSample`, `horizonHours`, `alwaysUpRate`, `excessWinRate`, `claim` |
| `failureCases` | `{ date, symbol, name, logoUrl, event, outcome, returnRate }` |
| `tier`, `tierBasis` | 라벨 등급(참고, 검증됨, 주의) |
| `history` | 국내 주식만. 판단 이력 수치 |
| `zone` | 가격 구간 |
| `gaugeTrackRecords` | 지금 심리 구간의 과거 분포(30일) |
| `riskGuard`, `evidence`, `missingData`, `dataFreshness` | 보유와 재료, 기준 시각 |
| `exchangeFlag` | 거래소 투자유의 |
| `modeDecision`, `dualDecision` | 옛 화면 호환용 |
| `disclaimer` | 면책 문구 |

| `zone.kind` | 내용 |
|---|---|
| `held_rule` | 보유 종목. 손실 방어, 1차 익절, 추세 보유 3단의 가격과 차이, `basis` |
| `observation` | 과거 가격 범위 `lower ≤ mid ≤ upper` 와 가격 차이(% 없음), 표본 |
| `unavailable` | `out_of_scope`, `excluded_asset`, `insufficient_price_history` |

---

## API Integration

### 1. 꼬리표

| `reason` | 뜻 |
|---|---|
| `insufficient_history` | 국내 일봉 이력 부족 |
| `exchange_warning` | 거래소 투자유의 |
| `stale_inputs` | 재료가 기준보다 오래됨 |
| `live_sample_short` | 실시간 표본이 모자라 과거 검산으로 채움 |
| `inputs_missing` | 재료가 하나도 없음 |
| `track_record_unavailable` | 성적을 읽지 못함 |
| `backtest_missing` | 과거 검산도 없음 |

### 2. 값 규칙

| 항목 | 동작 |
|---|---|
| 기본 모드 | 요청, 프로필 기본 모드, `scalp` 순. 국내 주식은 요청이 없으면 장기 |
| 채점 기간 | 단타 24시간(`scalp_24h`), 장기 30일(`long_term_30d`). 사람이 읽는 문구는 화면이 만든다 |
| 성적 | 같은 판단 유형 전체의 성적이다. 표본 0 이면 비율은 `null` |
| 가장 나빴던 값 | 관찰 수익률의 최솟값이다. 최대 낙폭이 아니다 |
| 게이지 | 표본 0 이면 배열에서 빼고 20 미만이면 `lowSample` |
| 부족한 3종 | 과거 검산으로 채운다. 실시간 숫자와 섞지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-40~49, FR-54~56, FR-60. 옛 FR-42 의 `renderable`, `blockedReason` 은 `caveats` 로 대체(`FEATURE-017`, `ADR-010`)
- **2026-11-11**: 라벨 등급 추가(`SRV-REQ-053` FR-7)
- **2026-11-10**: 판단 막힘을 없애고 꼬리표로 바꿈. 국내 소유자 제한 제거(`ADR-011`)
- **2026-09-24**: 채점 기간 표기를 `scalp_24h`, `long_term_30d` 로 통일. `maxDrawdown` 을 `worstObservedReturn` 으로 바꿈
- **2026-09-21**: 모드별 판단, 3종, 가격 구간 추가. `confidence` 제거
