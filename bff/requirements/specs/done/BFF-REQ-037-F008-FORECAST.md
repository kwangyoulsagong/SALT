---
id: BFF-REQ-037
feature: F008
area: bff
kind: API
title: "투자 > 종목 > 주요 사건 · 쏠림 API 정의 · 연동"
priority: high
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

종목의 주요 사건 일정과 쏠림 신호, 그리고 과거에 가격이 어떻게 움직였는지를 보여주는 API를 정의한다.

두 API 모두 소유자만 볼 수 있다. BFF는 서버 값을 확인해 옮기기만 한다.

## API Specs

### 주요 사건 (FR-8)

```
GET /api/app/coach/events?symbol=
```

- 로그인이 필요하고, 종목 형식이 틀리면 400이다.
- 반응 기간은 1일, 5일, 20일 세 개가 항상 온다.
- 국내 종목은 국내 일정 종류와 `scope` · `region`, 실적 정보(`earnings`)가 함께 온다(`BFF-REQ-043`).

### 쏠림 신호 (FR-9)

- 펀딩비와 김치 프리미엄 상태, 그때의 과거 반응을 준다.

```
GET /api/app/coach/positioning?symbol=
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 종목 형식 |
| 404 | 소유자가 아님 |

## API Integration

### 1. 요청 조건 (FR-1)

- 서버 응답을 0.8초까지 기다리고 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 과거 근거 세 가지 중 하나라도 없음 | 그 기간을 `contract_incomplete`로 막는다 |
| 모르는 사건 종류 | 버린다 |
| 상태 코드를 모르거나 백분위가 0~1 밖 | 그 상태를 `null`로 하고 반응도 뺀다 |

- BFF가 막힌 것을 여는 경우는 없다.

### 3. Empty / Error (FR-2 · FR-3)

| 상황 | 결과 |
|---|---|
| 서버 4xx | 그대로. 404를 '잠시 후 다시'로 바꾸지 않는다. 기능이 있다는 것을 알리지 않기 위해서다 |
| 서버 5xx, 시간 초과, 모양이 틀림 | 200 `{ status: "unavailable" }` |

### 4. 없어진 것 (FR-4~7)

- 주간 변동 범위 API(`/api/app/coach/forecast`)와 해설 스트림은 지웠다. 해설과 시나리오는 종목 패널 API가 준다(`BFF-REQ-052`).

## Changelog

- 관련 문서: `SRV-REQ-037` · `BFF-REQ-043` · `BFF-REQ-052` · `FE-REQ-064` · `ADR-003`
- 구현: `services/app-forecast.service.ts` · `events.viewmodel.ts` · `positioning.viewmodel.ts`
  - 이전: FR-1 `GET /api/app/coach/forecast`, FR-4 전망 뷰모델(기간 4개), FR-5 · 6 `ai-coach/explain` · `/explain/stream`, FR-7 `history[]`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — 짝 — 주요 사건 뷰모델(`events.viewmodel.ts`)에 종류 둘 · `earnings` 블록(주인 `BFF-REQ-043` FR-2)
- **2026-11-13**: F017 v4 순서 1a 짝(`feat/f017-v4-s1-scenario-always` — 이 REQ 가 머리 주인인 파일): 같은 서비스 파일 `getScenario` 주석 — 404(소유자 아님)는 시나리오에서 오지 않는다(주요 사건 · 쏠림은 그대로 소유자 전용). 주인 REQ `SRV-REQ-053` FR-10 · `BFF-REQ-052` FR-4 · `FE-REQ-064` FR-8
- **2026-11-13**: F017 v4 1e 짝(`FE-REQ-064` · `BFF-REQ-052`) — `app-forecast.service.ts`(머리 주인) `getScenario` 삭제 — 시나리오는 패널 응답으로(사건 · 쏠림 그대로). 동작 변경은 그 자리뿐
- **2026-11-12**: `GET /api/coach/forecast`(주간 변동 범위) 서버 · BFF 경로 삭제 — 화면 소비처 0(F017 v2 단계 5 가 시나리오 카드로 교체) · 코치 도구 · 해설 읽기 0 확인. 서버 `GetSymbolForecast` · `toForecastHorizon` · 리더 `cards` · `recentCloses`, BFF `getForecast` · `forecast.viewmodel` · 라우트. 예측 쪽 생성은 그대로. 서버 test 1238 → 1223 · BFF 456 → 447(지운 기능의 테스트만)
- **2026-11-11**: FR-6 해설 스트림 중계 은퇴 — 해설은 저장값 읽기(`BFF-REQ-052` FR-2) — F017 v2 단계 3(`feat/f017-s3-explain-always`)
- **2026-11-11**: F017 v2 단계 5 — 같은 서비스 파일에 `getScenario`(전망과 같은 규칙: 4xx 그대로 · 5xx 200 unavailable). 변동 범위 경로 `/api/app/coach/forecast` 는 그대로 둔다(화면 소비처는 지움 — `FE-REQ-064` FR-4)
- **2026-11-02**: 변경 없음. 해설 스트림 `message.card.citations[]` 에 서버가 `url` · `publishedAt` 을 더했다(`SRV-REQ-037` FR-12). BFF 는 이벤트 이름만 걸러 데이터는 그대로 옮긴다 — 코드 무변경. F008 해설 근거 슬라이스. 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-11-02**: 해설 스트림 중계 — `provider`(`replace` · `done` · `polish:active` 단계)가 데이터 그대로 지난다(테스트 고정). `@repo/core` `ExplainStreamEvent` 에 `ExplainProvider` · 계약 주석(흐르는 글자가 검사한 LLM 문장일 수 있다). 근거 `BFF-REQ-050` · `SRV-REQ-050` FR-13. 루트 `requirements/specs/done/F008-explain-llm-routing-slice.md`
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): 주요 사건 뷰모델에 국내 종류 4 · `scope` · `region`(옛 응답은 `market` · `us`)(`BFF-REQ-043` FR-1 · 2)
- **2026-10-29**: 변경 없음. 프론트 `entities/coach/api/endpoints.ts` 의 다른 줄(리스크 예산 경로 주석 "게이지 3" → "게이지 · 측정")만 바뀌었다 — 이 REQ 를 가리키는 경로 상수 · 주석 무변경(F009 슬라이스 9)
- **2026-10-23**: F011 5e — 변경 없음. `forecast.viewmodel` 이 막힘 사유를 문자열 그대로 옮긴다(새 국내 상태 사유 4개도). 실 BFF 4101 경유 000650 `investment_warning` 확인 · build · 251/251
- **2026-10-23**: F011 슬라이스 5d — 변경 없음. 국내 상세가 `/api/app/coach/forecast?symbol=<6자리>` 를 부른다. 심볼은 그대로 서버로 넘기고 4xx(404 = 소유자 아님)는 그대로 · 5xx 는 `unavailable` — 코인과 같은 뷰모델. 소비처 `FE-REQ-041` FR-23
- **2026-10-23**: F011 슬라이스 5d 후속 — 변경 없음. 서버 범위 `blockedReason` 에 `not_sharper_than_baseline` · `skill_not_significant` 가 새로 올 수 있다(국내). 뷰모델은 `String(raw.blockedReason)` 을 그대로 옮긴다 — 251/251
- **2026-09-27**: F008 슬라이스 23 — FR-9 쏠림 신호 중계. 서버 `SRV-REQ-037` FR-11 짝. `toHorizon` · `HORIZONS` 를 `events.viewmodel` 에서 내보내 같이 쓴다. 근거 `reports/checklists/BFF-REQ-037.md` §슬라이스 23
