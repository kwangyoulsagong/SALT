---
id: BFF-REQ-052
feature: F017
area: bff
kind: API
title: "투자 > AI 코치 > 종목 패널 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, AI 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-ai-coach-best-case.md
---

## Summary

종목 패널 API를 정의한다.

시나리오, 점검, 원인, 회사 사정, 성적, 해설, 내 기준을 한 번에 내려준다. BFF는 서버 값의 모양을 확인하고 깨진 부분만 내린다.

---

## API Specs

### GET /api/app/ai-coach/panel

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 영문 대문자와 숫자 1~20자 |

#### Response — 200

```json
{ "success": true, "data": { "symbol": "BTC", "market": "crypto", "generatedAt": "...", "horizonMode": { "1h": "scalp", "4h": "scalp", "1d": "long_term", "5d": "long_term" }, "scenario": { "horizons": [], "disclaimer": "..." }, "verdict": { "tier": "now", "status": "ok", "check": {} }, "cause": { "tier": "defect", "status": "degraded", "cause": null }, "company": { "tier": "defect", "status": "degraded", "brief": null }, "modes": { "scalp": {}, "longTerm": {} }, "mine": null, "cells": [], "degradedBlocks": [] } }
```

| 필드 | 설명 |
|---|---|
| `tier` · `status` | `now` → `ok`, `usual` · `longer` → `fallback`, `defect` → `degraded` |
| `scenario.horizons[]` | `1h` · `4h` · `1d` · `5d`. `source`(`model` · `base_rate`), `upOutOf100`, `upRange`, `range`, `invalidation`, `refPrice`, `track`, `basis`, `fallbackFrom`, `modelBlocked` |
| `verdict.check` | 점검 응답(BFF-REQ-052-03) |
| `cause.cause` | 원인(BFF-REQ-051) |
| `company.brief` | `headline`, `earnings`, `today`, `recent`, `sector`, `concern`, `windowDays`, `factCount` |
| `modes.*` | `judgment`(`action`, `label`, `headline`, `caveats`, `grade`), `track`(`sample`, `hitOutOf100`, `baselineOutOf100`, `misses`), `explanation` |
| `mine` | 보유가 없으면 `null`. `line`, `gapToLinePct`, `averageBuyPrice`, `unrealizedProfit`, `unrealizedProfitRate` |
| `cells[]` | 영역 11개의 `key`, `tier`, `status` |
| `degradedBlocks` | BFF가 모양 때문에 내린 영역 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_SYMBOL` | `symbol` 형식이 틀림 |
| 401 | 토큰이 없거나 거절 |
| 502 `coach_panel_unavailable` | 종목, 시장, 영역 묶음의 모양이 틀림(`message` 값) |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. 서버 `GET /api/coach/panel`을 400ms까지 기다리고 한 번 다시 시도한다.
- 옛 `/api/app/ai-coach/scenario`, `/explanation`은 410이고 대체 경로는 패널이다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 한 영역의 모양이 틀림 | 그 영역만 `defect` |
| 모델 예측에 확률, 범위, 무효 가격, 기준 가격, 성적, 빗나간 사례 중 하나가 없음 | 그 기간만 `defect`, `modelBlocked.reason: "contract_incomplete"` |
| 회사 사정 출처 주소가 http(s)가 아님 | 그 사실을 뺀다 |
| 성적 비율 | 100번 중 몇 번으로 바꾼다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 · 8 · 4 BFF-REQ-052 · FR-2 · 7 BFF-REQ-052-02 · FR-3 BFF-REQ-052-03 · FR-0 · 1 BFF-REQ-052-04 · FR-5 BFF-REQ-052-05
- **2026-11-14**: 회사 사정을 사실 값(`brief`)으로 바꾸고 `recent` 추가
- **2026-11-13**: 한 장 패널, 해설 스트림, 내 기준 추가(평단 포함). 기간별로 따로 있던 `/scenario` · `/explanation`은 410
- **2026-11-12**: 소식 태그 추가, 코인 뉴스 서버 경로 변경, 주간 변동 범위(`/coach/forecast`) 삭제
- **2026-11-11**: 점검, 해설, 등급, 시나리오 추가. 즉석 해설 삭제
- **2026-11-10**: 판단을 막는 `renderable`을 없애고 꼬리표로 바꿈(`ADR-010`). 마지막 판단, 호가 `pending`, 소식 `scope` 추가
- 관련 문서: `FEATURE-017`, `SRV-REQ-053`, `FE-REQ-063`, `FE-REQ-064`, `BFF-REQ-023`, `BFF-REQ-039`, `BFF-REQ-040`, `BFF-REQ-051`, `BFF-REQ-057`
