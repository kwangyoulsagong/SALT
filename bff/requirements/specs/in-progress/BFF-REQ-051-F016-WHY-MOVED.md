---
id: BFF-REQ-051
feature: F016
area: bff
kind: API
title: "투자 > 왜 움직였나 > 화면 API 정의 · 연동"
priority: high
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved.md
---

## Summary

오늘 가격이 왜 움직였는지 보여주는 카드, 시장 조치, 국내 오늘 소식, 장중 수급 API를 정의한다.

BFF는 숫자를 계산하지 않고 문장을 만들지 않는다.

## API Specs

### 왜 움직였나 (FR-1)

```
GET /api/app/market/kr/:code/why-moved
GET /api/app/market/:symbol/why-moved
```

| 필드 | 설명 |
|---|---|
| `date` · `show` · `reasons[]` · `usualRate` | 카드를 보여줄지와 이유 |
| `split` | `total` · `market` · `sector` · `idio` · `method` · `marketIndex` · `sectorIndex` · `sectorName` |
| `facts[]` · `unavailable[]` | 확인된 사실과 못 읽은 종류. 소식에는 `tag` |
| `cause` | 원인 |
| `summary` · `gate` | 요약 문장(`text` · `citations[]` · `label`)과 상태 |

### 시장 조치 (FR-2)

- 별도 API 없이 국내 요약과 상세 응답의 `marketActions`에 싣는다.

### 오늘 소식 (FR-3)

```
GET /api/app/market/kr/:code/news
```

`{ status, code, date, collectedAt, items: [{ id, kind, provider, title, publishedAt, related }] }`

### 장중 수급 (FR-4)

```
GET /api/app/market/kr/:code/flows/intraday
```

`{ status, code, date, program: { at, netQuantity, netValue, buyValue, sellValue, collectedAt } | null }`

- 외국인, 기관, 개인 수급은 서버 원천이 거절해 없다.

### 상태 표시 (FR-5)

- 국내 시세와 표에 `vi` · `caution` · `managed` · `liquidation` · `shortOverheat`, `lastTradeAt`, `moveCard`를 더한다.

## API Integration

### 1. 요청 조건 (FR-6 · FR-7)

| 항목 | 값 |
|---|---|
| 권한 | 서버 판정 그대로. 캐시하지 않는다 |
| 대기 | 0.8초. 5xx는 한 번 다시 시도 |
| 요약 문장 | 카드와 동시에 부른다 |

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 분해 값이 없음 | 카드를 숨긴다 |
| 사실 원천 하나 실패 | 그 종류만 `unavailable` |
| 요약이 인용한 사실이 응답에 없음 | `gate: "pending"` |
| 요약 호출 실패 | `gate: "unavailable"`. 카드는 보여준다 |
| 모르는 종류, 이유 | 버린다 |
| 모르는 `method` | 모양이 틀린 것으로 본다 |
| 옛 응답 | `marketActions`는 빈 배열, `related`는 빈 배열, `moveCard`는 `false` |

### 3. Empty / Error

| 상황 | 결과 |
|---|---|
| 코드 형식이 틀림 | 400 |
| 4xx | 그대로 |
| 5xx, 모양이 틀림 | `unavailable` |

### 4. 남은 확인

- 권한 없는 사용자의 국내 경로가 서버 값 그대로 404나 403인지 확인한다.

## Changelog

- 관련 문서: `SRV-REQ-051` · `052` · `053` · `FE-REQ-063` · `FE-REQ-065` · `BFF-REQ-040` · `BFF-REQ-052` · `FEATURE-016` · 루트 `F016-A` · `F016-B` · `F016-C` 슬라이스
- 구현: `why-moved.viewmodel.ts`(`why-moved.test.ts` 가 산술 0 확인) · `app-kr-stock.service.ts` · `move-summary.service.ts` `withMoveSummary` · `toKrMarketActionsVM`
  - 요약은 서버 두 경로(market · coach)를 BFF 가 합친다 — market 이 coach 를 부르면 의존 방향이 거꾸로다
  - 이전: `GET /api/app/market/kr/status` 계획, 코인 경로 `/market/crypto/:symbol/why-moved`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-13**: F017 v4 순서 1b 짝(`feat/f017-v4-s1-scenario-always` — 이 REQ 가 머리 주인인 파일): `why-moved.viewmodel.ts` 에 원인 칸(`cause`) — 이 REQ 의 ①② · ③ 옮기기 규칙 그대로 · 키 목록 테스트에 `cause`. 주인 REQ `SRV-REQ-053` FR-11 · 17 · `BFF-REQ-052` FR-6(앞당김) · `FE-REQ-063` FR-9
- **2026-11-12**: F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — 왜 움직였나 사실 뷰모델에 `tag`(소식만) — 사실 판정 · 모르는 kind 버리기는 그대로
- **2026-11-12**: 단계 D — FR-1 `summary` · `gate` · FR-7. 정정: ③ 은 BFF 가 서버 두 경로를 합친다(서버 why-moved 응답에 넣지 않음 — market 이 coach 를 부르면 의존이 거꾸로) · BFF 전용 gate `unavailable`
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `bff/src/services/app-kr-stock.service.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
- **2026-11-09**: 단계 C — FR-1(①② · summary 는 D) · FR-7 · 표 행 `moveCard`
- **2026-11-09**: FR-3 — 오늘 소식 `related` 칸(칸 셋 · 옛 서버 빈 배열, `FE-REQ-065`)
- **2026-11-06**: 신규(to-do)
- **2026-11-06**: 단계 B done — FR-3 · FR-4(정정: 프로그램만)
- **2026-11-06**: in-progress — 단계 A(FR-2 · 5) done. FR-2 를 별도 경로 대신 요약 · 상세 응답 칸으로 정정
