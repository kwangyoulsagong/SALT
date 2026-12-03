---
id: SRV-REQ-036
feature: F006
area: server
kind: API
title: "투자 > 시장 요약 띠 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, server, market, api, config]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

투자 화면 시장 요약 띠(`FEATURE-006` FR-64~67)의 계약 `GET /api/investment/market/summary`를 정의한다.

**무엇을 보여 줄지**는 서버가 정한다. 종목과 순서는 서버 설정을 따르고, 태그와 24시간 등락 금액은 서버가 계산하며, 작은 차트는 거래소 5분 단위 가격을 쓴다. 프론트는 종목 목록이나 태그 기준을 갖지 않고 금액도 계산하지 않는다(공통 수용 기준 3).

## API Specs

### 시장 요약 (FR-1)

- 공개 경로.

```
GET /api/investment/market/summary
```

#### Response — 200

| 필드 | 설명 |
|---|---|
| `featured` | 설정의 첫 심볼 |
| `items[]` | 종목 항목 |
| `items[].sparkline` | 거래소 5분봉 30개 종가(시간순). 실패하면 `null` (FR-5) |
| `items[].change24hAmount` | 24시간 등락 금액. 값이 없거나 −100% 이하면 `null` (FR-4) |
| `items[].high24h` · `low24h` · `tradeValue24h` | 원 단위 반올림 (FR-7) |
| `breadth` | 활성 종목의 24시간 오름 · 내림 · 그대로 수. 실패하면 `null` (FR-7) |
| `headlines` | 대표 종목 최근 뉴스 최대 3건. 실패하면 빈 배열 (FR-8) |
| `sparklineWindowMinutes` | 스파크라인 구간 |
| `degraded` | 일부 실패 |

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 종목 · 순서 (FR-2) | 설정 `MARKET_SUMMARY_SYMBOLS`(쉼표, 첫 심볼이 `featured`). 기본 `BTC,ETH,XRP,SOL,DOGE,ADA,TRX,SUI,AVAX,LINK`(대표 1 + 9) |
| 빈 설정 | 기동 실패 |
| 목록에 없는(비활성) 심볼 | 빠진다 |

### 2. 응답 → 화면 매핑

| 값 | 규칙 |
|---|---|
| 태그 `wide_move` (FR-3) | `\|change24h\| ≥ MARKET_SUMMARY_WIDE_MOVE_RATE`(기본 5). 방향을 말하는 태그를 만들지 않는다 |
| `change24hAmount` (FR-4) | 현재가 − 현재가 / (1 + 변동률). 도메인 `change24hAmountOf`. 원 단위 반올림은 컨트롤러 한 곳 |
| `breadth` (FR-7) | DB `count` 셋 |
| `headlines` (FR-8) | `SymbolNewsPort`로 9건을 받아 매체 꼬리 " - 매체"를 떼고 같은 제목을 합친다(도메인 `pickHeadlines`) |

### 3. 조회 동작

- 가격과 변동률은 **저장 시세**를 쓴다(거래소를 부르지 않는다). 실시간은 BFF WS가 맡는다. (FR-6)
- 스파크라인은 **1분 캐시**한다. (FR-5)

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 한 종목 스파크라인 실패 | 그 항목만 `null` + `degraded: true`. 오래된 캐시가 있으면 그것 |
| `breadth` 실패 | `null` + `degraded` |
| `headlines` 실패 | 빈 배열 + `degraded` |

### 5. 범위 밖

| 항목 | 사유 |
|---|---|
| 사유 태그 · 지수 · 환율 · 일정 | 소스 없음(`FE-REQ-037` 범위 밖과 같다) |
| 요약 전용 가격 갱신 | 저장 시세가 오래됐으면 오래된 값이 첫 화면에 나간다. WS가 곧 덮는다. 목록(`overview`)처럼 배경 갱신을 붙일지는 관찰 후 |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 배경: 2026-09-22 사용자 지적 "summary 는 서버에서 줘야지"
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): **변경 없음**(코인 경로) — 국내 요약(`SRV-REQ-042`)이 같은 응답 열 · 같은 태그 함수 `summaryTagsOf` · 분위기 모양 `MarketBreadth` 를 쓴다
- **2026-10-30**: 파일만 걸침 — 서버 `investment.controller.ts` 차트 주석의 REQ 인용 정정(`FE-REQ-010` → `SRV-REQ-008` FR-51, `36b09989`). 시장 요약 경로 무변경. 이 REQ 내용 무변경 — F004 슬라이스 19 차트 1주 탭. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-30**: 파일만 걸침 — `investment.controller.ts` 에 `searchAssets` 핸들러 추가. 시장 요약 경로 무변경 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-26**: F011 슬라이스 6(국내 지수 · 투자자 순매수) — 국내 주식 탭 요약은 이 경로를 쓰지 않는다 — 따로 `GET /api/market/kr/indices`(소유자 전용 · 설정 `KIS_SUMMARY_INDICES`, `SRV-REQ-040` FR-49). 같은 원칙(무엇을 보일지는 서버 설정 · 값은 저장값). 코인 요약 무변경
- **2026-09-22**: 신설 (`FE-REQ-037` 서버 소유 전환)
- **2026-09-22**: 개정 — FR-7 · FR-8(분위기 · 뉴스 · 고가/저가/거래대금), 기본 종목 10개. 화면이 비어 보인다는 피드백
