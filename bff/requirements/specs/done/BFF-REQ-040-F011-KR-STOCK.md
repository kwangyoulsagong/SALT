---
id: BFF-REQ-040
feature: F011
area: bff
kind: API
title: "투자 > 국내 주식 > 화면 API 정의 · 연동"
priority: high
created: 2026-10-08
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis.md §BFF/API 영향 · §슬라이스 순서 2
---

## Summary

국내 주식 화면의 조회 API와 실시간 시세 전달을 정의한다.

사람과 게스트 모두 볼 수 있다(`ADR-011`). BFF는 서버 값을 확인해 옮기기만 하고, 계산하지 않고, 캐시하지 않는다.

## API Specs

### 조회 (FR-1~4 · FR-11 · FR-27~29)

모두 `/api/app/market/kr` 아래다.

| API | 설명 |
|---|---|
| `GET /session` | 장 상태 `status` · `session` · `now` · `lastCloseAt` · `nextOpenAt` · `calendarKnown` · `holidayName`, 시세 공급 상태 `provider` |
| `GET /overview?limit&offset&sort&order&period` | 종목 표. `limit` 1~100(기본 50) |
| `GET /search?q=` | 2~30자 |
| `GET /:code` | 상세. `detail`, `tickSize`, `marketActions` 포함 |
| `GET /:code/chart?period&count` | `period`는 `1d` · `5m`, `count` 1~500(기본 120) |
| `GET /indices` | 지수 요약 |
| `GET /:code/investors?days=` | 투자자 순매수. 1~30일(기본 20) |
| `GET /:code/orderbook` | 호가 10단계 |

- 요약은 `BFF-REQ-044`, 일정은 `BFF-REQ-043`, 소식과 왜 움직였나는 `BFF-REQ-051`이 정한다.
- 종목 코드는 영문 대문자와 숫자 6자리다. 소문자는 대문자로 바꾼다. 틀리면 400이고 서버를 부르지 않는다.
- 표의 정렬 값은 서버와 같은 값만 받는다.

#### 종목 한 줄 (FR-2 · FR-12 · FR-14 · FR-30)

`code` · `name` · `market` · `price` · `change` · `changeRate` · `volume` · `tradeValue` · `marketCap` · `basePrice` · `upperLimit` · `lowerLimit` · `limitState` · `status[]` · `isHalted` · `feed` · `priceUpdatedAt` · `openPrice` · `highPrice` · `lowPrice` · `periodChange` · `logoUrl` · `afterHours { price, change, changeRate, volume, at }`

### 실시간 (FR-6~10)

- WebSocket 구독에 `assetType: "kr_stock"`을 붙인다. 응답에도 붙는다.

```
price_update { assetType: "kr_stock", symbol, currentPrice, change24h, change24hAmount, timestamp }
```

- 코인 `price_update`에는 `assetType: "crypto"`가 붙는다.

### 국내 주식이 함께 지나가는 다른 API

| API | 더해지는 것 | FR |
|---|---|---|
| 관심 종목 | `assetType: kr_stock`. 업비트 가격을 쓰지 않고 서버 값을 쓴다 | FR-13 |
| `POST /api/app/coach/trades` | `assetType`과 매매 계획 | FR-15 · FR-19 |
| 보유 요약 | 국내 주식이 있으면 이름과 로고를 붙인다 | FR-16 |
| 종목 판단 | `assetClass` · `history`, 사유 `mode_not_open` · `insufficient_history` | FR-17 |
| 판정 성적표 | `kr_stock.*` 묶음, `assetClass`, `sampleOrigin`, 사례 `name` · `logoUrl` | FR-18 · FR-21 · FR-22 |
| 크기 계산 | `gapScenarios`, `assumptions.sellTaxRate` | FR-20 · FR-23 |
| `GET /api/app/coach/mirror/kr-stock` | 국내 매매 습관 | FR-24 |
| `GET /api/app/coach/outcomes?assetType=` | `crypto` · `kr_stock` | FR-24 |
| 위험 한도 | `gauges.portfolioVolatility` | FR-25 |
| `GET /api/app/coach/review/monthly/kr-stock` | 국내 월간 돌아보기 | FR-26 |

## API Integration

### 1. 요청 조건 (FR-5)

| 조회 | 최대 대기 |
|---|---|
| 기본 | 0.8초, 한 번 다시 시도 |
| 차트 | 1.5초 |
| 호가 | 5초. 서버가 그때 증권사를 부른다 |
| 국내 매매 습관 | 8초, 다시 시도 안 함 |
| 월간 돌아보기 | 1.5초, 한 번 다시 시도 |

- 화면을 떠나면 서버 요청도 끊는다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 장 상태나 시세 상태를 모름 | 모양이 틀린 것으로 본다 |
| 모르는 배지 | 버린다 |
| 로고, 휴장 이름, 시간외 값이 없는 옛 응답 | `null` |
| 하한가 금액이 깨짐 | `gapScenarios` 전체를 `null` |
| 성적 출처가 없음 / 모르는 값 | `live` / `backtest` |
| 변동성의 양 끝 중 하나가 없음 | `insufficient_data` |

- 서버 필드 이름을 그대로 쓴다.

### 3. 실시간 연결 (FR-7~9)

| 항목 | 동작 |
|---|---|
| 서버 연결 | 사용자 연결마다 따로 연다 |
| 보내기 | 구독한 종목만, 0.5초마다 최신 값 |
| 인증 | 구독 메시지의 토큰이나 쿠키. 토큰은 메모리에만 둔다 |
| 거절(4xx, 꺼짐) | `error { assetType, code }`를 보내고 다시 열지 않는다. 401은 `KR_STOCK_AUTH_REQUIRED` |
| 끊김, 5xx | 1, 2, 5, 10, 30초 간격으로 다시 연다 |
| 45초 무응답 | 끊긴 것으로 본다 |
| 연결 종료 | 서버 연결도 끊는다 |
| 상한 | 사람 20, 게스트 20, 연결당 100종목. 넘으면 `KR_STREAM_LIMIT` |

- 업비트 구독에 국내 종목을 섞지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 400, 401, 404 | 그대로 |
| 503 `KR_STOCK_DISABLED` | 200 `disabled`. 화면은 탭을 숨긴다 |
| 그 밖의 5xx, 시간 초과, 모양이 틀림 | 200 `unavailable`. 0원 표를 주지 않는다 |

## Changelog

- 관련 문서: `SRV-REQ-040` · `FE-REQ-041` · `BFF-REQ-023` · `024` · `038` · `039` · `043` · `044` · `051` · `055` · `FEATURE-011`
- 구현: `services/app-kr-stock.service.ts` · `kr-stock.viewmodel.ts` · `kr-behavior-mirror.viewmodel.ts` · `websocket/managers/kr-stream.manager.ts` · `rest/routes/kr-stock.routes.ts`
  - 서버 SSE 를 연결마다 여는 이유: 서버가 연결마다 토큰을 판정한다
  - 이전: 소유자 전용(404), 중계 상한 20 하나, FR-16 은 홈 보유 요약이었다, FR-15 는 국내 주식 + 계획 400. 계획의 `lastTradeAt` · `nextCursor` 는 서버 `lastCloseAt` · `nextOffset`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
- **2026-11-12**: F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — 국내 소식 뷰모델 항목에 `tag`(측정 태그) — 키 목록 테스트 갱신
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `bff/src/rest/routes/coach.routes.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `bff/src/rest/routes/kr-stock.routes.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `bff/src/services/app-behavior-mirror.service.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `bff/src/websocket/handlers/kr-stock.handler.ts` — 국내 실시간 — 게스트 쿠키로도 열기 · 중계 상한 사람/게스트 따로 · 주석 정정
  - `bff/src/websocket/managers/__tests__/kr-stream.manager.test.ts` — 국내 실시간 — 게스트 쿠키로도 열기 · 중계 상한 사람/게스트 따로 · 주석 정정
  - `bff/src/websocket/managers/kr-stream.manager.ts` — 국내 실시간 — 게스트 쿠키로도 열기 · 중계 상한 사람/게스트 따로 · 주석 정정
  - `salt-microFe/packages/domain-invest/src/entities/coach/api/endpoints.ts` — "국내 소유자 전용" 주석 정정(`ADR-011`)
- **2026-11-09**: 국내 표 뷰모델 `moveCard` 칸(서버 판정 · 옛 서버 false) · why-moved 경로를 국내 서비스 `read` 규칙 그대로(F016 단계 C)
- **2026-11-09**: 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068` 주인) — `kr-stock.controller` · `kr-stock.routes` 에 국내 시황 본문 `/:code/news/:serial/body`(형식 400 · 소유자 판정은 서버) · `respond` 가 `KrResult` 아닌 뷰모델도 받게
- **2026-11-06**: F016 단계 A — 국내 시세 뷰모델에 넓힌 상태 칩 · `vi` · `lastTradeAt` · 상세에 `marketActions`(옛 서버면 null · 빈 배열). 주인 `BFF-REQ-051` FR-5 · 루트 `requirements/specs/done/F016-A-market-status-tags-slice.md`
- **2026-11-06**: 파일만 걸침(F016 단계 B) — `kr-stock` 경로 · 서비스 · 컨트롤러 테스트(머리에 이 REQ)에 F016 경로 둘(`/:code/news` · `/:code/flows/intraday`, `BFF-REQ-051`). 기존 국내 경로 · 응답 무변경. 루트 `requirements/specs/done/F016-B-kr-news-flows-slice.md`
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 국내 중계 서버 401 → `KR_STOCK_AUTH_REQUIRED` 한 코드(웹이 세션 갱신 뒤 다시 연결) · 구독 메시지 토큰 없이 연결 쿠키로(`fb9c85b3` · `721063fc`)
- **2026-11-02**: 변경 없음(짝 영역) — 서버 5분봉 보정 창(`SRV-REQ-040` FR-21) 정정. 응답 · 계약 무변경. 루트 `F011-minute-bar-window-slice.md`
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): 국내 라우터에 `/schedule`(`/:code` 앞) · `getSchedule` · `toKrScheduleVM` — 공개 일정이라 서버가 소유자 · 키를 안 본다(`BFF-REQ-043` FR-3)
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): 국내 라우터에 `/summary`(`/:code` 앞) · `getSummary`(공용 `read` — 404 올림 · 503 → disabled · 계약 깨짐 → unavailable) · `toKrMarketSummaryVM` — `BFF-REQ-044`
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`). 파일 1개(경로 이동 내용 무변경 1 · 수정 0 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- **2026-10-30**: 파일만 걸침 — 웹 `endpoints.ts` 에 검색 경로 추가(국내 경로 옆). 국내 계약 무변경 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-30**: 파일만 걸침 — 같은 `@repo/core` 파일(`tradeRisk.ts`)에 설정 타입이 늘었다. 이 REQ 계약 무변경
- **2026-10-30**: F011 FR-14(`SRV-REQ-040`) — ~~변경 없음.~~ 정정 2026-10-30 같은 날 후속 아래 FR-1 `holidayName` 추가. 서버가 KRX 공시 표로 미래 휴장을 알아 `calendarKnown` 이 참인 때가 늘어난다. FR-1 모양 무변경. 루트 `requirements/specs/in-progress/F011-fr14-future-holidays-slice.md`
- **2026-10-30**: FR-1 — `holidayName` 추가(F011 FR-41). 필드 없는 옛 서버 응답은 `null` · 문자열 아니면 계약 깨짐. 테스트 1 추가(298 pass). 실서버 → BFF HTTP 응답에 실림 확인. 루트 `requirements/specs/in-progress/F011-fr14-future-holidays-slice.md`
- **2026-10-29**: F009 FR-26 — FR-25 `portfolioVolatility` 뷰모델에 `contributions` · `tail` 추가(주인 `BFF-REQ-038` FR-14). FR-25 필드 · `ok` 판정 무변경
- **2026-10-27**: 슬라이스 6b — FR-29 호가 경로 · 뷰모델(타임아웃 5초) · FR-30 시세 `afterHours`. 테스트 270 → 276(뷰모델 4 · 서비스 1 · 컨트롤러 1)
- **2026-10-26**: 슬라이스 6 — FR-27 지수 · FR-28 투자자 순매수 경로 · 뷰모델. 테스트 265 → 270(서비스 4 · 컨트롤러 1)
- **2026-10-26**: 슬라이스 7f — FR-26 월간 복기 국내판 경로 · `assetType` · `name`. 뷰모델 주인 `BFF-REQ-038` · 경로 `BFF-REQ-023`(Changelog 같이). 테스트 263 → 265
- **2026-10-26**: 슬라이스 7e — FR-25 합산 변동성(추가 필드). 뷰모델 주인 `BFF-REQ-038`(Changelog 같이). 테스트 263
- **2026-10-26**: 슬라이스 7d 후속 — FR-24 배치 결과 구역 · 청산 목록 `assetType`. 테스트 262
- **2026-10-26**: 슬라이스 7d — FR-24 국내 미러 경로 · 뷰모델 신설(화면 계약 추가, 기존 `/mirror` 무변경). 미러 주인 `BFF-REQ-038`(Changelog 같이). 테스트 255 → 260
- **2026-10-26**: 슬라이스 7c — FR-23 `sellTaxRate`(추가 필드). 뷰모델 주인 `BFF-REQ-038`(Changelog 같이). 테스트 255(+1)
- **2026-10-26**: 슬라이스 7b 후속 — FR-22. 성적표 뷰모델 주인 `BFF-REQ-039`(Changelog 같이). 테스트 254
- **2026-10-26**: 슬라이스 7b — FR-21 `sampleOrigin`(추가 필드). 뷰모델 주인 `BFF-REQ-024`(Changelog 같이)
- **2026-10-26**: 슬라이스 7 — FR-20 size-check `gapScenarios`(추가 필드, 기존 무변경). 뷰모델 주인은 `BFF-REQ-038`(Changelog 같이). 테스트 251 → 252
- **2026-10-23**: F011 5e(국내 상태 억제) — 변경 없음. 전망 사유는 문자열 그대로 통과(`/api/app/coach/forecast`), 새 사유 4개도 같은 경로
- **2026-10-23**: F011 슬라이스 5d — 변경 없음. 국내 상세가 `/api/app/coach/forecast?symbol=<6자리>` 를 부른다(심볼 그대로 서버로 · 4xx 그대로 · 5xx `unavailable`, 코인과 같은 뷰모델). 소비처 `FE-REQ-041` FR-23
- **2026-10-08**: 초판 · FR-1~10 완료
- **2026-10-08**: FR-14 — `logoUrl` 통과(`ad5217a`). 테스트 243/243
- **2026-10-08**: FR-11~13 — 화면을 코인과 같게(`FE-REQ-041`): 필터 · 당일 시가/고가/저가 · 기간 수익률 · 관심 종목 `kr_stock`. 첫 소비처가 생겨 미검증 "비소유자 subscribed 선응답"을 화면이 처리(탭 없음 · 거부 코드)
- **2026-10-08**: 슬라이스 3b — FR-15 거래 기록 `assetType` · FR-16 보유 요약 국내 주식 이름 · 로고. 테스트 249/249(경로 3 · 요약 3 · 기존 거래 응답 고정값에 `assetType`)
- **2026-10-08**: 슬라이스 4 — FR-17~19(판단 자산군 · 이력 · 사유 2종 · 성적표 접두 · 계획 400 해제). 테스트 251/251(모드 블록 국내 주식 1 · 성적표 1 · 계획 400 기대값을 201 로)
