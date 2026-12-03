---
id: BFF-REQ-044
feature: F011
area: bff
kind: API
title: "투자 > 국내 주식 > 시장 요약 API 정의 · 연동"
priority: high
created: 2026-10-30
revised: 2026-12-03
status: done (2026-11-02)
source: salt-server/requirements/specs/done/SRV-REQ-042-F011-KR-MARKET-SUMMARY.md
---

## Summary

국내 주식 탭 위쪽의 시장 요약 API를 정의한다.

코인 요약과 같은 이름과 뜻을 쓰고, 국내에만 있는 값을 더한다.

## API Specs

### 국내 시장 요약 (FR-1)

```
GET /api/app/market/kr/summary
```

| 필드 | 설명 |
|---|---|
| `name` · `currentPrice` · `change24h` · `change24hAmount` · `tags` · `sparkline` · `high24h` 등 | 코인 요약과 같은 뜻 |
| `kind` · `sparklineDate` · `schedule` | 항목 종류, 작은 차트의 날짜, 일정 |
| `assetClass` · `changeBasis` | 자산 종류, 등락 기준 |
| `marketActions` | 시장 조치 |

- 실시간 가격은 국내 WebSocket을 쓴다(`BFF-REQ-040`). 지수는 화면이 1분마다 다시 읽는다. (FR-4)

## API Integration

### 1. 응답 → 화면 매핑 (FR-3)

| 상황 | 결과 |
|---|---|
| 모르는 태그나 일정 종류 | 버린다 |
| 차트 점이 하나 | `null` |
| 모르는 시장 조치 | 버린다. 모양이 틀린 행은 오류 |
| 서버 `degraded` | 그대로 |

- 금액은 서버가 반올림한 값 그대로다.

### 2. Empty / Error (FR-2)

| 상황 | 결과 |
|---|---|
| 404 | 그대로 |
| 503 `KR_STOCK_DISABLED` | 200 `disabled` |
| 그 밖의 5xx, 모양이 틀림 | 200 `unavailable` |

- 캐시하지 않는다.

## Changelog

- 관련 문서: `SRV-REQ-042` · `BFF-REQ-040` · `BFF-REQ-051` FR-2 · `performance-bff.md` §4
- 구현: `app-kr-stock.service.ts` `getSummary` · `kr-stock.viewmodel.ts` `toKrMarketSummaryVM` · `@repo/core/marketKr` `KrMarketSummary` · 커밋 `2018f8c6` · 검증 `reports/checklists/BFF-REQ-044.md`
  - 이전: "코인과 같은 타입(`packages/core`)" 을 계획했으나 BFF 는 pnpm 워크스페이스 밖이라 같은 이름 · 뜻으로
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `bff/src/services/app-kr-stock.service.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
- **2026-11-06**: F016 단계 A — 국내 요약 뷰모델에 `marketActions`(모르는 kind 버림 · 모양이 틀린 행은 계약 오류). 주인 `BFF-REQ-051` FR-2 · 루트 `requirements/specs/done/F016-A-market-status-tags-slice.md`
- **2026-11-02**: 구현 · done. FR-1 "같은 타입(packages/core)" 을 "같은 이름 · 뜻 + 국내 계약은 core 한 벌"로 정정. 테스트 6(뷰모델 5 · 서비스 1)
- **2026-10-30**: 신규(to-do)
