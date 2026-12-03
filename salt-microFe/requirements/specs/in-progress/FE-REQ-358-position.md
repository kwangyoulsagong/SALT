---
id: FE-REQ-358
split_from: FE-REQ-032
feature: F006
area: fe
kind: API
title: "투자 > 포트폴리오 > 포지션 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

포지션 영역이 부르는 BFF API 와 연동 방식을 정의한다.

개요(요약 · 레이더)와 평가금 흐름을 브라우저에서 따로 받는다.

---

## API Specs

### 포지션 개요

- 총 평가금 요약과 리스크 레이더.

`GET /api/app/portfolio/position`

| Response 필드 | 타입 | 설명 |
|---|---|---|
| `empty` | boolean | 보유 0 |
| `hero` | object \| null | `totalValueKrw` · `unrealizedProfitKrw` · `unrealizedProfitRatePct` · `investedKrw` · `holdingsCount` · `topWeight` · `return30dPct` |
| `radar` | array \| null | `key` · `value` · `raw` · `limit` · `breached` · `reasonCode` · `subjectName` |
| `degraded` · `degradedReasons` | boolean · string[] | 일부 값이 빠진 사유 |
| `namesDegraded` | boolean | 종목 이름을 못 붙임 |

| 값 | 목록 |
|---|---|
| `radar[].key` | `concentration` · `volatility` · `drawdown` · `news` |
| `reasonCode` | `over_limit` · `within_limit` · `insufficient_data` |

---

### 평가금 흐름

- 기간별 평가금과 최대 낙폭.

`GET /api/app/portfolio/position/flow?range={range}`

| Query Parameter | 타입 | 필수 | 설명 |
|---|---|---|---|
| `range` | `1w` \| `1m` \| `3m` \| `1y` | O | 기간 |

Response — 200

```json
{ "range": "1m", "points": [ { "date": "2026-11-18", "valueKrw": 1000000 } ], "maxDrawdown": null, "periodReturnPct": null, "missingSymbols": [], "degraded": false, "degradedReasons": [] }
```

---

## API Integration

### 1. 요청 조건

| 항목 | 규칙 |
|---|---|
| 호출 위치 | 브라우저. 로그인했을 때만 |
| 기본 기간 | `1m` |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| `empty` | 첫 기록 안내 |
| `value: null` | `데이터 부족` |
| `return30dPct: null` | `30일 미만 보유` |
| `degradedReasons` | 정해 둔 안내 문구 |
| `missingSymbols` | `종가가 아직 없는 종목({종목})은 그날 평가금에서 빠졌어요.` |

### 3. 조회 동작

| 항목 | 동작 |
|---|---|
| 신선도 | 30초 |
| 기간 변경 | 흐름만 부르고 이전 데이터를 남긴다 |

### 4. Empty / Error

| 상태 | 처리 |
|---|---|
| 개요 실패 | `포지션을 불러오지 못했어요.` |
| 흐름 실패 | `평가금 흐름을 불러오지 못했어요.` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| `/portfolio` 위 | 요약 · 흐름 · 레이더, 그 아래 보유 목록 |

### 6. 검증

| 항목 | 기준 |
|---|---|
| 타입 | BFF 와 `@repo/core` 정의가 글자 그대로 같은지 시험이 대조한다 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-032 의 FR-60 · 68 · 69 가 이 파일
  - 지금과 다른 원안: FR-60 서버 컴포넌트 첫 조회와 `/portfolio` · `/portfolio/performance` 경로는 브라우저 조회와 `/position` · `/position/flow` 로 · FR-69 길이 4 튜플 타입은 배열
- **2026-11-18**: 포지션 1단계
