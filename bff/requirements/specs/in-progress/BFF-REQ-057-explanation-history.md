---
id: BFF-REQ-057
feature: F017
area: bff
kind: API
title: "투자 > 해설 > 지난 날 해설 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, AI 코치]
created: 2026-11-26
revised: 2026-12-03
status: in-progress
source: "짝 `SRV-REQ-063` · `FE-REQ-079`"
---

## Summary

지난 날 해설을 그날 쓴 원문 그대로 다시 보는 API를 정의한다.

그날 판정 옆에 그날과 그 뒤의 실제 등락을 함께 내려준다.

---

## API Specs

### GET /api/app/ai-coach/explanation/history

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 영문 대문자와 숫자 1~20자 |
| `mode` | string | 예 | `scalp` · `long_term` |
| `days` | integer | 아니오 | 1~14 |

#### Response — 200

```json
{ "success": true, "data": { "symbol": "BTC", "mode": "scalp", "disclaimer": "...", "days": [{ "tradeDay": "2026-12-02", "generatedAt": "...", "action": "wait", "provider": "gemini", "sentences": [], "dayChangeRate": -3.2, "changeSinceRate": null }] } }
```

| 필드 | 설명 |
|---|---|
| `action` | `review_short_opportunity` · `review_accumulation` · `wait` · `avoid` |
| `sentences` | 그날 원문. 성적과 틀렸던 때 문장은 뺀다 |
| `dayChangeRate` · `changeSinceRate` | 없으면 `null` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_SYMBOL` · `INVALID_MODE` · `INVALID_DAYS` | 값이 틀림 |
| 401 | 토큰이 없다 |
| 502 `explanation_history_unavailable` | 모양이 틀림(`message` 값) |

---

## API Integration

### 1. 요청 조건

- 서버 `GET /api/ai-coach/explanation/history`를 400ms까지 기다리고 한 번 다시 시도한다. 화면을 떠나면 끊는다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 날짜가 없음 | 200 `days: []` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~5 BFF-REQ-057
- **2026-11-26**: 경로와 응답 추가
- 관련 문서: `SRV-REQ-063`, `FE-REQ-079`
