---
id: BFF-REQ-035
feature: F006
area: bff
kind: API
title: "투자 > 시장 요약 > API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, bff, market, websocket]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

투자 화면 위쪽의 시장 요약에 쓰는 API와 실시간 시세의 등락 금액을 정의한다.

무엇을 요약할지는 서버가 정한다. BFF는 계산하지 않고 모양만 맞춘다.

## API Specs

### 시장 요약 (FR-1)

- 로그인 없이 부를 수 있다.

```
GET /api/app/market/summary
```

| 필드 | 설명 |
|---|---|
| `featured` · `items[]` | `symbol` · `name` · `logoUrl` · `currentPrice` · `change24h` · `change24hAmount` · `tags` · `sparkline` · `high24h` · `low24h` · `tradeValue24h` |
| `sparklineWindowMinutes` | 작은 차트의 기간 |
| `breadth` | 오른 수, 내린 수, 그대로인 수, 전체 |
| `headlines[]` | `id` · `title` · `url` · `source` · `publishedAt` |
| `degraded` | 일부가 빠졌는지 |

- `/:symbol`보다 먼저 등록한다. 뒤에 두면 `summary`가 종목 이름으로 읽혀 401이 난다.

#### Error

| 상태 | 경우 |
|---|---|
| 4xx | 서버의 거절 그대로 |
| 502 · 504 | 서버 실패 · 시간 초과 |

### 실시간 시세 (FR-4)

- WebSocket `price_update`에 거래소의 등락 금액(`signed_change_price`)을 `change24hAmount`로 싣는다.

## API Integration

### 1. 응답 → 화면 매핑 (FR-2)

| 상황 | 결과 |
|---|---|
| 한글 이름 없음 | 종목 코드를 이름으로 쓴다 |
| 모르는 태그 | 버린다. 지금 아는 태그는 `wide_move` 하나다 |
| 차트 점이 2개 미만 | `sparkline: null` |
| 셀 종목이 없음 | `breadth: null` |
| 뉴스 없음 | 빈 목록 |

### 2. Empty / Error (FR-3)

- 실패는 공통 오류 처리가 상태 코드를 정한다.

## Changelog

- 관련 문서: `SRV-REQ-036` · `FE-REQ-037`
- 구현: `services/market-summary.viewmodel.ts` · `market-overview.service.ts` · `rest/routes/market.routes.ts` · `services/upbit-ticker.ts`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
- **2026-11-09**: 코인 시장 화면 컨트롤러에 why-moved 경로(F016 단계 C `BFF-REQ-051`) — 시장 요약 띠 경로 무변경
- **2026-10-30**: 파일만 걸침 — 웹 `endpoints.ts` 에 검색 경로 추가(시장 요약 경로 옆). 계약 무변경 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-30**: 파일만 걸침 — 웹 `entities/market/model/types.ts` 에 `ChartPeriod.Week`. 이 REQ 내용 무변경 — F004 슬라이스 19 차트 1주 탭. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-09-22**: 신설 (`FE-REQ-037` 서버 소유 전환)
- **2026-09-22**: 개정 — `breadth` · `headlines` · 고가/저가/거래대금 전달
