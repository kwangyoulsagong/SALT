---
id: BFF-REQ-057
feature: F017
area: bff
kind: API
title: "투자 > 해설 > 지난 날 해설 API 정의 · 연동"
priority: high
created: 2026-11-26
revised: 2026-12-03
status: in-progress
source: "짝 `SRV-REQ-063` · `FE-REQ-079`"
---

## Summary

지난 날 해설을 그날 쓴 원문 그대로 다시 보는 API를 정의한다.

그날 판정 옆에 그날과 그 뒤의 실제 등락을 함께 보여준다. 지금 데이터로 다시 쓰지 않고, 빗나간 날도 똑같이 보여준다.

## API Specs

### 지난 날 해설 (FR-1)

```
GET /api/app/ai-coach/explanation/history?symbol&mode[&days]
```

| 이름 | 필수 | 설명 |
|---|---|---|
| `symbol` | 예 | 종목 |
| `mode` | 예 | `scalp` · `long_term` |
| `days` | 아니오 | 1~14 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 값이 틀림 |
| 502 `explanation_history_unavailable` | 서버 응답 모양이 틀림 |

## API Integration

### 1. 요청 조건 (FR-4)

- 0.4초까지 기다리고 한 번 다시 시도한다. 화면을 떠나면 서버 요청도 끊는다.

### 2. 응답 → 화면 매핑 (FR-2)

- 문장은 오늘 해설과 같은 규칙으로 옮긴다. 인용 주소는 http(s)만 쓴다.
- 성적과 틀렸던 때(`track` · `miss`)는 지금 값이라 뺀다.
- 등락률이 없으면 `null`이다. 0으로 채우지 않는다.

### 3. Empty / Error (FR-3)

- 날짜가 하나도 없는 것은 정상이다. 깨진 응답으로 문장을 지어내지 않는다.

### 4. 배치 (FR-5)

- 은퇴한 `/api/app/ai-coach/explanation`의 410보다 코치 라우터가 먼저라 이 하위 경로는 정상으로 받는다.

### 5. 검증

- 원문과 등락률 유지, `track` 제외, 빈 목록, `null` 유지, 깨진 모양 6가지를 시험한다.

## Changelog

- 관련 문서: `SRV-REQ-063` · `FE-REQ-079` · 루트 `F017-explanation-days-slice.md`
- 구현: `toExplanationHistoryViewModel` · `toExplanationSentence`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-26**: 신규(`feat/ai-commentary-history`) — 경로 · 뷰모델 · 시험 9. 서버 짝 `SRV-REQ-063` · 화면 `FE-REQ-079` · 루트 `F017-explanation-days-slice.md`
