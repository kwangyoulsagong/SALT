---
id: BFF-REQ-001
title: AI 코치 > 미리보기 API 정의 · 연동
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

AI 코치 미리보기 API의 정의와 연동을 정의한다.

투자 화면 옆 미리보기에 종목의 머리말, 배지, 단타 · 장기 판단과 서버가 계산한 점수(`score`)를 내려준다. 주문, 거래소로 가는 링크, 자동매매 값은 없다.

---

## API Specs

### GET /api/app/ai-coach/preview

- 한 종목의 판단 미리보기를 돌려준다. 로그인이 필요하다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 아니오 | 없으면 `BTC`. 대문자로 바꿔 쓴다 |

#### Response — 200

```json
{
  "success": true,
  "data": {
    "symbol": "BTC",
    "headline": "BTC 단타 관점은 관망입니다. 손절 기준이 없는 진입은 손실 폭을 미리 정하지 못합니다.",
    "badge": "관망",
    "decisions": {
      "scalp": {
        "mode": "scalp",
        "label": "관망",
        "action": "wait",
        "riskLevel": "medium",
        "timeframe": "24h",
        "headline": "BTC 단타 관점은 관망입니다. 손절 기준이 없는 진입은 손실 폭을 미리 정하지 못합니다.",
        "reasons": [],
        "risks": ["기술 지표가 과열권에 가깝습니다."],
        "score": 50
      },
      "longTerm": null
    },
    "reasons": [],
    "risks": ["기술 지표가 과열권에 가깝습니다."],
    "missingData": [],
    "dataFreshness": { "priceUpdatedAt": "2026-12-03T01:00:00.000Z" }
  }
}
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `symbol` | string | 종목 |
| `headline` | string \| null | 투자유의 종목이면 `null` |
| `badge` | string \| null | 고른 모드의 판단 이름. 판단이 없으면 `null` |
| `decisions.scalp` · `decisions.longTerm` | object \| null | 모드별 판단 |
| `decisions.*.label` | string | `단타 기회 후보` · `장기 모아가기 후보` · `관망` · `지금은 피하기` |
| `decisions.*.action` | string | `review_short_opportunity` · `review_accumulation` · `wait` · `avoid` |
| `decisions.*.riskLevel` | string | `medium` · `high` |
| `decisions.*.timeframe` | string | `24h` · `30d` |
| `decisions.*.score` | number | 0~100. 서버 값 그대로 |
| `reasons` · `risks` | string[] | 고른 모드의 근거와 위험 |
| `missingData` | string[] | 빠진 재료 |
| `dataFreshness` | object | 서버의 기준 시각 값 그대로 |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 토큰이 없다 |
| 4xx | 서버가 거절하면 상태와 코드를 그대로 전달한다 |
| 504 `UPSTREAM_TIMEOUT` | 서버 응답 시간 초과 |

---

## API Integration

### 1. 요청 조건

- 받은 토큰으로 서버 `GET /ai-coach?symbol=&preview=true`를 부른다.
- 조회라서 실패하면 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 서버 | 화면 |
|---|---|
| `modeDecision.label` | `badge` |
| `modeDecision.reasons` · `risks` | `reasons` · `risks` |
| `dualDecision.scalp` · `longTerm` | `decisions.scalp` · `decisions.longTerm` |

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 판단 없음 | `badge`와 해당 모드가 `null`. `관망`을 만들어 넣지 않는다 |
| 투자유의 | `headline`, `badge`, 두 모드가 `null`, `reasons`와 `risks`는 빈 배열 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 미리보기 이 파일 · 상세 BFF-REQ-001-02 · 설정 BFF-REQ-001-03 · 피드백 BFF-REQ-001-04
- **2026-10-29**: `BFF-REQ-023` · `024`로 상세 계약을 바꾸고 `confidence`를 제거, 해설 경로에 로그인 필수
- **2026-05-25**: 최초 작성
