---
id: BFF-REQ-039
feature: F010
area: bff
kind: API
title: "투자 > 판정 > 위험 값 · 성적표 API 정의 · 연동"
priority: high
created: 2026-09-29
revised: 2026-12-03
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §9-4 · §10 슬라이스 3
---

## Summary

판정 화면이 쓰는 위험 값, 시장 국면, 손익 비대칭, 가격선 근거, 판정 성적표를 정의한다.

BFF는 서버가 좋다고 말하지 않은 것을 좋게 바꾸지 않는다. 계산도 판정도 하지 않는다.

## API Specs

| API | 더해지는 값 | FR |
|---|---|---|
| `GET /api/app/coach/risk-budget` | `gauges.btcBeta { status, betaSum, btcEquivalentKrw, coveredWeight, missingSymbols }`, `market` | FR-1 · FR-2 |
| `GET /api/app/coach/mirror` | `lossAsymmetry { ratio, maxLossKrw, maxGainKrw, window }` | FR-3 |
| 종목 판단, 리포트 `exitPlans[]`, `/profit-plan` | 가격선 근거 `basis`(`volatility` · `fixed`) | FR-4 |

### 판정 성적표 (FR-5 · FR-8)

```
GET /api/app/coach/scoreboard
```

- 묶음마다 `assetClass`, `sampleOrigin`, `returnDistribution { horizonDays, buckets[6], p25, median, p75 }`가 있다.
- 사례에는 종목 `name` · `logoUrl`이 있다.

### 거래소 경고 (FR-6)

- 응답에 `exchangeFlag { warning, cautions[], fetchedAt }` 또는 `null`이 온다.

## API Integration

### 1. 요청 조건

- 성적표는 1.5초까지 기다리고 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 비트코인 환산 합이 없음 | `insufficient_data`. `exceeded`를 붙이지 않는다 |
| 국면의 기준일 `asOf` 없음 | `market: null` |
| 200일선 없음 | `trendOpen: null`. 서버 기본값 `true`를 쓰지 않는다 |
| 다음 일정 | `fomc` · `cpi`만 |
| 손익 금액의 부호가 뒤집힘 | `null` |
| 모르는 가격선 근거 | `basis`를 뺀다 |
| 표본 부족 표시(`lowSample`)가 없음 | 부족으로 본다 |
| 수익률 분포의 구간이 빠지거나 음수 | `returnDistribution: null` |
| 거래소 투자유의 | 판정을 막는 쪽으로만 고친다(`exchange_warning`) |
| 판단 재료가 멈춤 | 서버 사유 `stale_inputs`를 그대로 옮긴다 (FR-7) |

- 깨진 묶음과 사례는 빼고, 남는 것이 없으면 `insufficient_data`다.
- 확률이나 기대 수익 값은 없다.

### 3. Empty / Error

| 상황 | 결과 |
|---|---|
| 고지 문구나 묶음 목록이 없음, 5xx | 200 `unavailable` |
| 4xx | 그대로 |

## Changelog

- 관련 문서: `SRV-REQ-024` · `SRV-REQ-025` · `FE-REQ-040` · `BFF-REQ-040` · `SRV-REQ-024` FR-191~194 · `SRV-REQ-025` FR-53 · FR-62 · F004 FR-33
- 구현: `services/trade-risk.viewmodel.ts` · `behavior-mirror.viewmodel.ts` · `judgment-scoreboard.viewmodel.ts` · `symbol-coach.viewmodel.ts`
  - 이전: 성적표 수익률 분포는 소비처가 없어 옮기지 않았다. `getPreview` 는 유의 종목이면 `headline` · `badge` · `decisions` · 근거를 비웠다
  - 출처: `requirements/reports/research/2026-09-27-ai-judgment-upgrade.md` §9-4
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `bff/src/services/judgment-scoreboard.viewmodel.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
- **2026-10-30**: FR-8 추가 · 완료 — 성적표 그룹 `returnDistribution` 전달(F004 슬라이스 17 판정 근거 상세). 예전 주석 "분포는 화면이 아직 안 써서 옮기지 않는다"를 지웠고 결정 4 를 개정했다. 근거 `requirements/specs/done/F004-fe-signal-evidence-slice.md`
- **2026-10-30**: 파일만 걸침 — 같은 `@repo/core` 파일(`tradeRisk.ts`)에 설정 타입이 늘었다. 이 REQ 계약 무변경
- **2026-10-29**: F009 슬라이스 9 — 변경 없음. 같은 뷰모델 파일(`trade-risk.viewmodel.ts`)에 `portfolioVolatility` 두 칸이 붙었고(주인 `BFF-REQ-038` FR-14), 프론트가 BTC 베타 덮은 몫 표시를 내림으로 고쳤다(`FE-REQ-040` FR-2) — FR-1 `btcBeta` · FR-2 `market` 뷰모델 · 테스트 무변경(288/0)
- **2026-10-26**: F011 슬라이스 7b — 성적표 그룹 `sampleOrigin` · 사례 `name` · `logoUrl`(`BFF-REQ-040` FR-22)
- **2026-10-08**: F011 슬라이스 4 — 성적표 정규식이 `kr_stock.<mode>.<action>` 그룹을 버리던 것을 받고 그룹 `assetClass` 추가 · 판단 사유 2종(`mode_not_open` · `insufficient_history`) 타입. 근거 `BFF-REQ-040` FR-17 · 18
- **2026-10-07**: FR-7 추가 · 완료 — 재료 정지 `stale_inputs`(F010 슬라이스 7)
- **2026-09-30**: FR-6 추가 · 완료 — 거래소 투자유의 · 주의 표시
- **2026-09-29**: 초판 · FR-1~5 완료(`78652d5` · `afd29af`)
