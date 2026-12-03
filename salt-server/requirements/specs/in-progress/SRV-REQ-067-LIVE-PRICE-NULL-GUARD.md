---
id: SRV-REQ-067
feature: F000
area: backend
kind: FIX
title: "시장 > 시세 일괄 반영 입력 경계 스키마 정의 — 숫자가 아닌 행 하나가 배치 전체를 500 으로 만들지 않는다"
priority: high
labels: [스키마 정의, 시장]
created: 2026-12-02
revised: 2026-12-03
status: in-progress
source: "수집 점검 실측(2026-12-02 15:06 KST 부터 관심 목록 시세 반영 5초마다 500) → 사용자 \"베스트케이스로 · 고쳐야지\""
---

## Summary

시세 일괄 반영 내부 경로의 입력 경계를 정의한다. 2026-12-02 15:06 KST 부터 `POST /api/investment/internal/update-prices` 가 5초마다 500 이었다 — `[DecimalError] Invalid argument: null` at `PrismaWatchlistRepository.applyPrices`(`new Prisma.Decimal(price.currentPrice)`). 새로 상장해 아직 체결이 없는 코인(RITUAL)은 거래소 시세의 `trade_price` 가 `null` 이고 BFF 가 그대로 넘겼다. 갱신은 한 문장이라 한 행이 배치 전체(100여 종목)를 깨뜨렸다.

같은 모양의 내부 경로 `POST /api/portfolio/internal/update-prices`(보유 평가)도 같은 입력을 받는다 — `null` 가격이면 평가금이 0 이 되거나 같은 오류다. **불변식 — 한 행이 배치를 깨지 않는다.** 가격은 양의 유한수, 변동률은 유한수인 행만 반영하고 나머지 행은 건너뛴다. 경로마다 고치지 않고 입력 경계 하나(`shared/presentation/livePriceBatch`)를 두 경로가 쓴다.

## Data Definition

### 서비스 · 단계 · 테이블 · BFF (msa §1)

| 질문 | 답 |
|---|---|
| ① 서비스 | `market` · `portfolio`(각자 경로) |
| ② 단계 | Express |
| ③ 테이블 | 표 변경 0 |
| ④ BFF | 무변경 — 응답에 `skipped` 칸이 **더해질** 뿐 · BFF 쪽 null 거르기는 별도 작업 |

### 행 스키마 (FR-1)

| 항목 | 내용 |
|---|---|
| 공통 `livePriceRowBase` | symbol 1~20자 · `currentPrice` 양의 유한수 |
| 관심 목록 | 위 + `priceChange24h` 유한수 |
| 보유 | 가격만 |

### 일괄 분리 `partitionLivePrices` (FR-2)

| 입력 | 결과 |
|---|---|
| 배열이 아님 | `ZodError`(400) |
| 틀린 행 | 버리고 나머지를 반영 |
| 버린 행 | 심볼을 응답 `data.skipped` 에 담는다 |
| 경고 | 종목마다 시간당 한 줄 |

### 적용 경로 (FR-3)

- 두 내부 경로가 같은 경계를 거친다 — 관심 목록(`investment.controller`) · 보유 평가(`portfolio.controller`).
- Swagger 설명을 갱신한다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 확인: FR-1~3 done(구현 · 실측 2026-12-02, `fix/srv-req-067-069-coin-judgment-inputs`, 루트 `requirements/specs/in-progress/F010-coin-judgment-inputs-slice.md`)
  - 확인(수용 기준): 경계 표 시험 — null · undefined · NaN · ±Infinity · 문자열 · 0 · 음수 · 빈 심볼 · 행이 null/문자열(17칸) · 사고 모양(RITUAL null 이 BTC · ETH 를 막지 않음) · 배열 아님 400 [x]
  - 확인(수용 기준): 경로별 행 스키마 시험(관심 목록 · 보유) [x]
  - 확인(수용 기준): 실측 — 이 브랜치 앱을 임시 포트로 띄워 두 경로에 RITUAL null 포함 배치: 200 · `skipped: ["RITUAL"]` · 빈 본문 400(관심 목록에 코인 0 · 코인 보유 0 이라 UPDATE 0행) [x]
  - 확인(수용 기준): 운영 서버 재기동 뒤 500 이 멈춘 것 확인 — launchd 재기동은 사용자 몫 [ ]
- **2026-12-02**: 신규 · FR-1~3 구현 · 실측(`fix/srv-req-067-069-coin-judgment-inputs`, 루트 `requirements/specs/in-progress/F010-coin-judgment-inputs-slice.md`)
