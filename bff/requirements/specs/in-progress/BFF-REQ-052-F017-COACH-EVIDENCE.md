---
id: BFF-REQ-052
feature: F017
area: bff
kind: API
title: "투자 > AI 코치 > 패널 · 해설 API 정의 · 연동"
priority: high
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-ai-coach-best-case.md
---

## Summary

AI 코치 화면의 API를 정의한다. 종목 패널 한 번 호출과 해설 스트림, 점검, 판단 상세, 소식 태그를 다룬다.

BFF는 숫자를 계산하지 않고 판정하지 않는다. 서버 값의 모양만 확인하고, 깨진 것은 막기만 한다.

## API Specs

### 종목 패널 (FR-6 · FR-8)

```
GET /api/app/ai-coach/panel?symbol=
```

`{ horizons[4], verdict, cause{ kind, headline, strength, evidence[], result }, company{ brief, facts, recent }, track{ hits, sample, baseline, miss }, mine?, explanation{ ready } }`

- `mine`은 보유가 있을 때만 있고 평균 단가와 평가 손익이 들어간다. 매입가 숨김이면 뺀다.

### 해설 (FR-2 · FR-7)

```
GET /api/app/ai-coach/explain/stream
```

- 이벤트는 `snapshot` · `sentence` · `fallback` · `done` · `ping`이다.
- 해설은 `{ symbol, mode, tier: latest|previous|template|none, aiGenerated, provider, generatedAt, sentences[{ section, text, citations[] }], track, miss, disclaimer }`다.
- 지난 날 해설은 `BFF-REQ-057`이 정한다.

### 점검 (FR-3)

```
GET /api/app/ai-coach/check?symbol&side=buy|sell
```

`summary`, `status: ok | below_min | no_condition`, `upRange`, `sampleDays`, `dots`

### 판단 상세 (FR-0 · FR-1)

- `GET /api/app/ai-coach/detail`의 모드마다 `observations[]`, `judgment`, `trackRecord`, `failureCases`, `caveats[]`, `tier`, `tierBasis`가 있다.
- 국내 호가에는 `pending`, 국내 소식에는 `scope: today | recent`가 있다.

### 소식 태그 (FR-5)

- 국내 소식, 코인 뉴스, 왜 움직였나의 사실에 `eventKind` · `reaction` · `preMove5d` · `label`을 붙인다.

### 은퇴 (FR-4)

- `/api/app/ai-coach/scenario`와 `/explanation`은 410이고 대체 경로는 패널이다.

## API Integration

### 1. 요청 조건

| API | 대기 |
|---|---|
| 패널 | 0.4초 |
| 점검 | 0.2초 목표 |
| 해설 스트림 | 30초 동안 조용하면 끊음. 압축과 버퍼링 끔, 15초마다 `ping` |

- 화면이 떠나면 서버 연결도 끊는다. 해설 생성은 서버가 끝까지 한다.

### 2. 판단 상세 (FR-0 · FR-1)

| 상황 | 결과 |
|---|---|
| 서버 판단이 시간 초과 | 같은 토큰, 종목, 모드의 10분 안 마지막 판단을 `staleSince`와 함께 |
| 근거 세 가지 중 결함 | 꼬리표를 달고 보여준다 |
| 모르는 꼬리표 | `unknown`으로 센다 |
| 모르는 등급, 옛 응답 | `reference` |
| 검증됨 등급인데 실제 운영 출처가 아님 | 낮춘다 |
| 꼬리표 목록, 판단, 성적이 없음 | 그 모드만 `unavailable` |

- 마지막 판단은 사용자 id가 아니라 토큰 해시로 찾는다. 위조 토큰이 남의 판단을 읽지 못하게 한다.

### 3. 패널 (FR-4 · FR-6)

| 상황 | 결과 |
|---|---|
| 한 영역의 모양이 깨짐 | 그 영역만 `defect`, `degradedBlocks`에 기록 |
| 종목, 시장 등 머리 부분이 깨짐 | 502 |
| 401 | 전체 401 |
| 시나리오 기간에 확률, 범위, 성적, 빗나간 사례 중 하나가 없음 | 그 기간만 `contract_incomplete` |
| 회사 사정의 출처가 http(s)가 아님 | 그 영역만 결함 |

- 시나리오는 기간 네 개이고 모델 예측과 과거 실제 결과 두 출처가 있다.

### 4. 해설 (FR-2)

| 상황 | 결과 |
|---|---|
| 빈 문장, 인용 없는 문장 | 모양이 틀린 것으로 본다 |
| 스트림의 깨진 문장 | 버린다 |
| 인용 주소 | http(s)만 |

### 5. 남은 확인

- 원 응답에서 화면 데이터까지의 계약 시험.
- 코치 API의 p95 400ms 이하 측정과 숫자 계산이 없다는 시험.

## Changelog

- 관련 문서: `FEATURE-017` · `ADR-010` · `SRV-REQ-053` · `FE-REQ-063` · `FE-REQ-064` · `BFF-REQ-023` · `BFF-REQ-024` FR-31 · `BFF-REQ-039` · `BFF-REQ-040` · `BFF-REQ-051` · `BFF-REQ-057` · `FC-REQ-028` · `SRV-REQ-040` · 루트 `F017-v4-one-panel-global-plan.md` · `SRV-REQ-053` FR-9 · FR-13 · FR-15
- 구현: `coach-panel.viewmodel.ts` · `explanation.viewmodel.ts` · `news-tag.viewmodel.ts` · `why-moved.viewmodel.ts` · `RETIRED_PATHS`
  - 커밋: FR-0 `8baf8109` · `001aac19` · `f73bbc9f`, FR-1 `f843104e` · `7796338b`, FR-3 `aa3c1393`, FR-4 `33d1c061` · `d2237fb3`, FR-5 `55fba89c` · `95f9a35e`
  - 이전: 모드가 `renderable` 판별 union, 즉석 해설 `POST /explain` · `/explain/stream`, `GET /ai-coach/explanation` · `/scenario`, 주간 변동 범위 `/coach/forecast`, 물어보기 SSE(뺌)
  - 실측: 157종목 실패 0 · p95 144ms(2026-11-13)
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-26**: 코치 경로에 `/explanation/history` 추가 — 해설 뷰모델 `toExplanationSentence` 재사용(`BFF-REQ-057`)
- **2026-11-14**: F017 v4 2d — 패널 `company`: `reason` 대신 `brief`(사실 칸 · 출처 주소 검사) · 해설 뷰모델 `safeUrl` 공유
- **2026-11-14**: F017 v4 2b — 회사 사정 `recent` 칸(오늘이 아닌 창 안 사실)
- **2026-11-13**: v4 한 장 패널(`requirements/specs/in-progress/F017-v4-one-panel-global-plan.md`) — FR-6 패널 뷰모델 한 콜 · FR-7 해설 스트림 중계 · FR-8 내 기준(to-do)
- **2026-11-13**: FR-8 정정 — 평단 기본 포함
- **2026-11-13**: F017 v4 순서 1a(`feat/f017-v4-s1-scenario-always`) FR-4 개정 — 시나리오 뷰모델 지평 넷 · 두 출처(`source` · `tier` · `fallbackFrom` · `fallbackLabel` · `basis` · `modelBlocked`). 모델 칸은 여전히 막을 수만 · 과거 실제 결과 칸은 재료가 틀리면 결함 단(숫자 0). 404(소유자 아님)는 이제 오지 않는다. 서버 `SRV-REQ-053` FR-10
- **2026-11-13**: F017 v4 순서 1b(`feat/f017-v4-s1-scenario-always`) FR-6 일부 앞당김 — 패널 한 콜 전에 '왜 움직였나' 응답에 `cause`(원인 → 근거 → 결과)를 옮긴다(`why-moved.viewmodel.ts` `toMoveCauseVM`). 막을 수만: 단계가 근거 수와 안 맞는 원인 · 모르는 종류 · 단계는 버리고, 원인 칸이 깨지면 그 칸만 `null`(①② 는 그대로). 문장 · 단계를 만들지 않는다
- **2026-11-13**: F017 v4 순서 1c(`feat/f017-v4-s1-scenario-always`) FR-2 해설 뷰모델 칸 둘 허용(`track` · `miss` — 서버가 판단 블록 값으로 쓴 '얼마나 믿을까' · '틀렸던 때'). 옮기기만 · 모르는 칸은 여전히 계약 깨짐
- **2026-11-13**: F017 v4 순서 1d(`feat/f017-v4-s1d-coach-panel`) FR-6 · FR-8 done — `GET /api/app/ai-coach/panel` · `coach-panel.viewmodel.ts` 는 칸마다 이미 있는 칸별 뷰모델 그대로(시나리오 · 점검 · 원인 · 해설 · 꼬리표) — 막는 규칙이 하나. 칸 안이 깨지면 그 칸만 `defect` + `degradedBlocks`(서버가 결함으로 준 칸은 세지 않음) · 머리(심볼 · 시장 · 칸 묶음)가 깨지면 502 · 401 그대로. 칸 표 `cells` 는 BFF 가 마지막 단으로 다시 만든다(화면이 보는 단 = 상태 점검이 세는 단). 숫자 모양만: 성적 100번 중 맞힌 번 · 기준(적중률 − 초과분, 관망은 null) · 틀렸던 때 = 빗나간 사례만. 예산 400ms(코치 상세와 같다). 실측 BFF 경유 157종목 실패 0 · 내린 칸 0 · p95 144ms
- **2026-11-13**: F017 v4 순서 1e(`feat/f017-v4-s1d-coach-panel`) FR-6 마저 — 웹이 패널로 옮겨 칸별 `/api/app/ai-coach/scenario` · `/explanation` 소비처 0 → 라우트 · 서비스 메서드 삭제, 1주 410 + `replacement: /api/app/ai-coach/panel`(`RETIRED_PATHS`). 뷰모델 둘은 패널이 칸마다 쓰므로 남김. `/check` 는 목록 미리보기 패널(`coach-panel`)이 아직 써서 남김
- **2026-11-13**: F017 v4 순서 1f(`feat/f017-v4-s1d-coach-panel`) FR-7 done — `GET /api/app/ai-coach/explain/stream` 중계(`openAuthStream` GET · 조용한 시간 30초 · 압축 없음 · `X-Accel-Buffering: no` · 15초 ping). 이벤트마다 뷰모델 검사 — 깨진 문장은 버림 · 깨진 한 벌은 `error {code}` · 서버 error 는 코드만. 화면이 떠나면 서버 연결도 끊음(생성은 서버가 끝까지)
- **2026-11-12**: FR-5 done(단계 6) — 측정 태그 뷰모델 · 코인 뉴스 upstream 전환. 테스트 453
- **2026-11-12**: `GET /api/coach/forecast`(주간 변동 범위) 서버 · BFF 경로 삭제 — 화면 소비처 0(F017 v2 단계 5 가 시나리오 카드로 교체) · 코치 도구 · 해설 읽기 0 확인. 서버 `GetSymbolForecast` · `toForecastHorizon` · 리더 `cards` · `recentCloses`, BFF `getForecast` · `forecast.viewmodel` · 라우트. 예측 쪽 생성은 그대로. 서버 test 1238 → 1223 · BFF 456 → 447(지운 기능의 테스트만)
- **2026-11-11**: 단계 2(`feat/f017-s2-checks-plain-line`) FR-3 done `aa3c1393` — 서버 문장 그대로 · `dots`(100칸 중 칠할 칸 = 비율 반올림 — 표시 변환, 새 판정 0) · 예산 200ms
- **2026-11-11**: 단계 3(`feat/f017-s3-explain-always`) FR-2 done — 해설 뷰모델 `explanation.viewmodel.ts` · 경로 하나 · 즉석 해설 · 스트림 중계 · `client-kind` · `concurrency` 유틸 삭제(쓰는 곳 0)
- **2026-11-11**: 단계 4(`feat/f017-s4-grade`) — FR-1 등급 칸 done(`7796338b`): `tier` · `tierBasis` 를 서버 값 그대로, 검증됨은 출처 라이브 · 주의는 출처 있음일 때만(서버와 같은 불변식)
- **2026-11-11**: 단계 5(`feat/f017-s5-short-direction`) FR-4 done `33d1c061` — `/api/app/ai-coach/scenario` · 뷰모델 막을 수만(`contract_incomplete`) · 4xx 그대로 · 5xx unavailable
- **2026-11-11**: 단계 5 정정(`d2237fb3`) — 성적에 `alwaysNotUpRate`(늘 안 오른다 = 확신 행 − 늘 오른다 맞힘). @2 진단: 확신 99% 가 '안 오름' 쪽이라 늘 오른다만으론 기준이 약했다. 막힌 카드에도 나가는 줄
- **2026-11-10**: FR-1 done `f843104e` — 판별 union 폐지 · 3종 결함은 보이고 깨진 모양만 `null`(문장 정정) · 테스트 443/443. 실측 2026-11-10(코인 거래대금 상위 100 + 국내 유니버스 50, BFF 150요청): 판단 보임 300/300 모드(전 코인 단타 33 · 장기 0 · 국내 단타 0 · 국내 장기 38/57) · 3종 다 있음 코인 단타 90 · 국내 장기 50(21 은 과거 검산으로 채움) · 3종 결함 160(코인 장기 100 · 국내 단타 50 · 코인 단타 10 — 코인 과거 검산 `FC-REQ-028` FR-5 · 국내 단타 원장 `SRV-REQ-040` FR-63 이 채운다) · BFF p50 33ms · p95 94ms
- **2026-11-10**: v2 — FR-1 모드 뷰모델 판별 union 폐지 · 3종 늘 · `caveats[]` · `tier` · 3종 결함은 `unavailable` + 셈 · FR-3 `summary` · `below_min`(`FEATURE-017` v2)
- **2026-11-10**: to-do → in-progress. 개정 — FR-0 결함 셋 done(`8baf8109` · `001aac19` · `f73bbc9f`) · FR-2 해설 4단 · FR-3 점검 · FR-4 시나리오 · FR-5 태그. 물어보기 뺌
- **2026-11-09**: 신규(to-do)
