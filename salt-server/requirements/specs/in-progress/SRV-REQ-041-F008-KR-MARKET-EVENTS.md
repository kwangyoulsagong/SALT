---
id: SRV-REQ-041
feature: F008
area: server
kind: API
title: "코치 > 국내 주요 사건 · 다가오는 국내 일정 API 정의"
priority: high
labels: [API 정의, API 연동, 코치]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

국내 주요 사건 읽기와 다가오는 국내 일정 목록 API를 정의한다. `GET /api/coach/events`(`SRV-REQ-037` FR-10 · `GetSymbolEvents`)는 종류를 `fomc | cpi | jobs` 로 좁혀 읽고 그 밖의 행을 버린다(`coach/domain/policy/macroEvents.ts` `MACRO_EVENT_KINDS`). 국내 종류를 열고, 국내 종목 코드로도 읽게 한다.

일정 자체(날짜 · 종류)는 공개 사실이고, 과거 반응 분포는 전망이다. 그래서 둘을 가른다 — 과거 반응이 붙은 카드는 소유자 전용(아니면 404, `ADR-003`), 다가오는 일정 목록(날짜 · 종류 · D-day 만)은 로그인 사용자 전부.

## API Specs

### 종목 사건 — `GET /api/coach/events` 확장 (FR-1 · FR-2 · FR-3 · FR-4)

- 종류 (FR-1): `MacroEventKind` 에 국내 4종 · `kr_earnings` · `kr_ir` 를 더한다. 종류 → 지역(`us` · `kr`) · 범위(`market` · `symbol`) 표는 `coach/domain/policy/macroEvents.ts` 한 곳
- 국내 종목 코드 (FR-2): `GetSymbolEvents` 가 국내 종목 코드(6자리, 전망 카드와 같은 표기)를 받는다. 국내 종목엔 국내 종류 + 미국 거시(`FC-REQ-021` FR-8 이 계산했으면)를, 코인엔 미국 거시만
- 행 (FR-3): 응답 행에 `scope: "market" \| "symbol"` · `region: "us" \| "kr"`. 금액 없음 · 문장 없음(라벨은 프론트 i18n). 3종(표본 · 분포와 평소 분포 · 빗나간 때) 게이트는 지금 함수 그대로
- 실적 블록 (FR-4): 응답 최상위 `earnings` 블록(`coach/domain/policy/earningsOutlook.ts`) — 실적은 날짜를 미리 몰라 `v_event_card`(앞 35일 일정)에 탈 자리가 없다

`{ periodEnd, annual, confirmed: { at, timeKnown, source } | null, expected: { from, to, sample, hits, judged, misses[], deadline } | null, blockedReason, horizons[] }`

```
earnings: {
  periodEnd, annual,
  confirmed: { at, timeKnown, source } | null,
  expected: { from, to, sample, hits, judged, misses[], deadline } | null,
  blockedReason, horizons[]
}
```

| 항목 | 내용 |
|---|---|
| 확정 일정 | 확정 일정이 아직 안 지났으면 그것만 준다 |
| 예상 창 | 종목에 `kr_ir` 확정 일정이 없으면 `expectedWindow: { from, to, sample }`(`v_kr_earnings_window`, 마지막 분기 종료일 + lag 최소 · 최대). 예상 창에 워크포워드 적중 · 빗나간 결산 · 법정 기한을 붙인다. 창 끝이 오늘 전이면 `window_past` |
| 반응 | `horizons` 는 `v_kr_earnings_reaction`(사건 카드와 같은 게이트 `toEventHorizon`) |
| 표본 하한 | `renderable=false` 면 창도 싣지 않는다. 표본 하한 5(연간 결산 표본 — `FC-REQ-021` FR-14) |
| 코인 · 행 없음 | `null` |

Error

| 코드 | 경우 |
|---|---|
| 404 | 소유자가 아니다(`ADR-003`) |

### 국내 시장 일정 — `GET /api/market/kr/schedule?days=14` (FR-5)

- 앞으로 N일(최대 35) 국내 시장 일정의 날짜 · 종류만 준다. 분포 없음 → 소유자 검사 없음, `authMiddleware` 만
- 국내 주식 기능이 꺼진(KIS 키 없음) 상태여도 일정은 예측 DB 에서 오므로 동작한다
- 지난 일정 · 종목 사건은 뺀다

| Query Parameter | 타입 | 필수 | 설명 |
|---|---|---|---|
| `days` | number | X | 앞으로 N일, 최대 35 |

Response — 200: `{ days, items: [{ kind, eventAt, daysUntil }] }`

```
{ days, items: [{ kind, eventAt, daysUntil }] }
```

| 필드 | 설명 |
|---|---|
| `daysUntil` | KST 달력 차이를 서버가 센다 |

Error

| 코드 | 경우 |
|---|---|
| `UNAVAILABLE`(503) | 예측 DB 가 꺼져 있다. 오류 코드 `MARKET_SCHEDULE_UNAVAILABLE` |

## API Integration

### 1. 읽는 곳

| 항목 | 내용 |
|---|---|
| 일정 읽기 (FR-5) | `market` 컨텍스트 포트 `MarketScheduleReader` + `PrismaMarketScheduleReader`(`forecast.v_upcoming_event`, `DB-REQ-034` FR-7). `coach` 가 `market` 뒤에 조립돼 coach API 를 부르면 순환이다 |
| 성능 (FR-6) | 두 경로 모두 뷰 1회 읽기 · 100ms(`performance-server.md` 단순 조회) |
| Swagger (FR-7) | `/api/coach/events` 응답 스키마에 FR-3 · FR-4 필드, FR-5 신규 경로 |

### 2. 배치 — 실적 공시 · 일정 수집 (FR-8 · FR-9 · FR-10)

| 위치 | 내용 |
|---|---|
| 실적 공시 수집 (FR-8) | 유니버스 종목마다 정기(A) · 거래소(I) 목록을 처음 2016-01-01 부터, 그 뒤 20시간마다 최근 14일(`CollectDartEarnings`, 뉴스 워커 5분 회차 · 회차당 5종목). 실적 공시(잠정실적 · 손익구조 변경 · 분기 · 반기 · 사업보고서) · IR · 결산실적 예고만 남긴다 — 자회사 · 전망 · 정정 머리말 제외(`news/domain/DartEarnings.ts` 분류 표). 5분 공시 회차(`CollectDartDisclosures`)도 같은 행을 처음 본 시각으로 넣는다. 표 `dart_earnings_filing` · `dart_earnings_sync` — 회사 사정 목록(`dart_filing`)과 따로(10년 이력이 사전등록 `event-window@2` 원천과 회사 사정 칸을 바꾸지 않게) |
| IR · 예고 본문 일정 (FR-9) | 최근 1년 접수만, 회차당 20건 · 1초 간격 · 시도 3회. IR: 마지막 '1. 일시' 블록(정정 뒤 양식)의 첫 날짜 · 다음 칸 전 첫 시각(유가 · 코스닥 양식 둘), '개최목적' 칸이 기간 + 실적일 때만 실적 IR(내용 칸은 보지 않는다 — 실적 뒤 콘퍼런스 표본) + 목적이 적은 결산(`periodFromText`). 예고: '결산실적 공시예정일' · '결산대상기간 종료일'. 원문 저장 0 · LLM 0 |
| 예측 export 뷰 (FR-10) | `public.v_dart_earnings_export` — 예측은 DART 를 부르지 않는다(`FC-REQ-026` FR-7) |

### 3. 연동 대상

| 소비처 | 내용 |
|---|---|
| BFF | `BFF-REQ-043` — 새 필드 중계 · 새 경로 |
| 프론트 | `FE-REQ-046` |

### 4. 하지 않는 것

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 일정 요약 문장(LLM) | 숫자는 분포뿐이라 문장이 더하는 정보가 적고, 생성형 결과물 표시 의무(AI 기본법 제31조)를 먼저 화면 규칙으로 정해야 한다 | FEATURE-008 FR-72 결정 시 |
| 일정 알림 | 알림은 1종(`signal_update`)만 — `notification/policy/kindGate` | 알림 종류 확장 결정 시 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 구현 단계 배너 · FR-4 정정 표기를 여기로 옮겼다
  - 배너(2026-11-02 1단계 구현): FR-1 · 2 · 3 · 5 · 6 · 7. FR-4(예상 창)는 2단계. 검증 `checklists/SRV-REQ-041.md`
  - 배너(2026-11-17 2단계 구현, `feat/f008-slice24-s2-earnings-window`): FR-1(종목 사건 둘) · FR-4(정정 — 응답 `earnings` 블록) · FR-8~10 신규(실적 공시 수집 · IR · 예고 본문 일정 · export 뷰)
  - FR-4 이력: 1단계 설계는 행에 예상 창을 싣는 것이었고, 2026-11-17 정정 · 구현으로 응답 최상위 `earnings` 블록이 됐다. 표본 하한 8 → 5. 옛 표기: 표본 < 8 이면 창도 싣지 않는다
  - FR-1 이력: 국내 4종(1단계) · `kr_earnings` · `kr_ir`(2단계)
- **2026-11-17**: F008 슬라이스 24 2단계 확인 3회차 — 기존 현상 둘 고침(장중 · 재기동 뒤 504, DART 014 재시도)(`feat/f008-slice24-s2-earnings-window`) — 짝 — **DART 014 재시도** — 원문 실패 수가 프로세스 메모리에만 있어 뉴스 워커가 재기동할 때마다 같은 공시 5건을 세 번씩 다시 불렀다(11-16 부터 39회). 013 · 014(다시 불러도 같은 답)는 본문 표에 `empty` 로 남긴다(`isPermanentDartMiss` · `markDisclosureMissing`) — 실회차 17:21 두 건 남김 · 17:26 회차부터 다시 부르는 공시 0. 실적 본문 읽기도 014 면 첫 시도에 끝. 지나가는 실패(020 한도 · 점검)는 그대로 다시 본다(경계 시험)
- **2026-11-17**: F008 슬라이스 24 2단계 확인 2회차(실토큰 · 실회차, `feat/f008-slice24-s2-earnings-window`) — 확인 2회차 — 실토큰 HTTP · 실로그인 화면 충족, 실적 회차 새 코드 정상
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — **FR-1 · 4(정정 — `earnings` 블록) · FR-8~10 신규 구현** — 실적 공시 수집(2016~) · IR · 예고 본문 일정 · export 뷰
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-server/src/market/application/GetKrMarketSchedule.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/presentation/krStock.controller.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): **변경 없음**(경로) — 일정 읽기(`MarketScheduleReader` · `toKrSchedule`)를 국내 요약이 재사용, 응답 `schedule` 최대 3건 · 창 35일. 웹은 `/schedule` 대신 요약 응답을 쓴다
- **2026-11-02**: 1단계 구현 · in-progress. 국내 종목은 두 전망 키(`KRW-` · 맨 코드)를 다 묻고 걸린 키로 자산군을 안다 — 코인엔 미국 거시만(`REGIONS_FOR`). 종류 → 지역 · 범위 표 `EVENT_KIND_META` 한 곳. 응답 순서 = 종목 사건 → 시장 일정, 같은 범위 안은 시각 순. 실서버 p95 11ms
- **2026-10-30**: 신규(to-do)
