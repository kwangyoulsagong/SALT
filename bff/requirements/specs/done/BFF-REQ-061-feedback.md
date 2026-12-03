---
id: BFF-REQ-061
split_from: BFF-REQ-001
title: AI 코치 > 피드백 기록 API 정의 · 연동
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

AI 코치 판단 피드백 기록 API의 정의와 연동을 정의한다.

판단을 따랐는지, 무시했는지와 그 결과를 남기고 기록 번호와 시각을 돌려받는다.

---

## API Specs

### POST /api/app/ai-coach/feedback

- 피드백 한 건을 기록한다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 1~20자 |
| `mode` | string | 예 | `scalp` · `long_term` |
| `action` | string | 예 | `followed` · `ignored` · `saved` · `dismissed` |
| `outcome` | string | 아니오 | `unknown`(기본) · `profit` · `loss` · `breakeven` |
| `insightId` | string | 아니오 | 대상 판단 |
| `note` | string | 아니오 | 500자 이하 |

#### Response — 201

```json
{ "success": true, "data": { "id": "...", "symbol": "BTC", "recordedAt": "2026-12-03T01:00:00.000Z", "status": "recorded" } }
```

| 필드 | 설명 |
|---|---|
| `id` · `symbol` | 서버 값 |
| `recordedAt` | 서버의 생성 시각 |
| `status` | 항상 `recorded` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 필수 값이 없거나 형식이 다르다 |
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

- 받은 토큰으로 서버 `POST /ai-coach/feedback`에 본문을 그대로 보낸다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 피드백 이 파일
- **2026-05-25**: 최초 작성 (`BFF-REQ-001`)
