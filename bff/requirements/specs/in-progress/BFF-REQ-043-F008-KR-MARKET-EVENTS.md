---
id: BFF-REQ-043
feature: F008
area: bff
kind: API
title: "투자 > 국내 주식 > 주요 사건 · 일정 API 정의 · 연동"
priority: high
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

국내 종목의 주요 사건과 다가오는 국내 일정 API를 정의한다.

BFF는 판정하거나 계산하지 않고 서버 값의 모양만 맞춘다.

## API Specs

### 주요 사건 (FR-1 · FR-2)

```
GET /api/app/coach/events?symbol=
```

- 국내 종목 코드를 그대로 서버에 넘긴다. 소유자가 아니면 404다.

| 필드 | 설명 |
|---|---|
| `scope` · `region` | 시장 전체인지 종목인지, 어느 나라인지. 옛 응답은 `market` · `us` |
| 종류 | `kr_bok_rate`, `kr_earnings`, `kr_ir` 등 코드 그대로. 문장은 화면이 만든다 |
| `earnings` | 실적 발표 예상 기간과 과거 적중. 코인과 옛 응답은 `null` |

### 국내 일정 (FR-3)

```
GET /api/app/market/kr/schedule?days=
```

## API Integration

### 1. 응답 → 화면 매핑 (FR-2)

| 상황 | 결과 |
|---|---|
| 예상 기간의 날짜 모양이 틀리거나 시작이 끝보다 늦음 | 기간을 빼고 `contract_incomplete` |
| 판정 수가 0이거나 적중이 판정보다 많음 | 위와 같음 |
| 확정 일정이 있음 | 예상 기간을 싣지 않는다 |
| 빗나간 사례 | 모양이 맞는 최근 3건 |
| 일정의 모르는 종류, 깨진 줄 | 버린다 |

### 2. Empty / Error

| 상황 | 결과 |
|---|---|
| 404, 503 | 그대로 |

- 캐시하지 않는다.

### 3. 검증 (FR-4)

- 국내 줄, 시장과 종목 범위, 예상 기간이 있고 없음, 확정 일정, 깨진 기간, 옛 응답, 503을 시험한다.

## Changelog

- 관련 문서: `BFF-REQ-037` · `SRV-REQ-041` FR-4 · `FE-REQ-046` FR-5 · `FEATURE-008` · `checklists/BFF-REQ-043.md`
- 구현: `events.viewmodel.ts` `toEarningsOutlook` · `kr-stock.routes.ts`(`/schedule` 은 `/:code` 앞)
  - 이전: FR-2 는 `expectedWindow` 필드였다
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — FR-2 완료(`earnings` 블록 — 막기만 · 종류 `kr_earnings` · `kr_ir`) · FR-4 시험
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `bff/src/rest/routes/kr-stock.routes.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `bff/src/services/app-kr-stock.service.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
- **2026-11-02**: 1단계 구현 · in-progress. `/schedule` 은 `/:code` 앞(라우터 순서가 계약). 일정 뷰모델은 모르는 종류 · 깨진 행을 버린다. 캐시 없음(국내 경로 규칙 그대로)
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): 변경 없음(짝 영역) — 웹은 이제 `/schedule` 을 부르지 않는다(일정 3건은 요약 응답 `schedule` 안, `FE-REQ-046` FR-5 정정). 경로는 남긴다 — 공개 일정이라 앱 · 다른 화면이 쓸 수 있다
- **2026-10-30**: 신규(to-do)
