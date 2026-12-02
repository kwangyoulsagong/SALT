---
id: SRV-REQ-069
feature: F010
area: backend
kind: FIX
title: "코인 시장 심리 — 판단 대상마다 매시 계산하고, 최대 나이보다 오래된 심리는 판단 재료로 쓰지 않는다"
priority: high
created: 2026-12-02
status: in-progress
source: "OPS-006 수집기 전수 조사(market_sentiments 11-16 뒤 멈춤) → 사용자 \"베스트케이스로 · 고쳐야지\""
---

## Summary

`market_sentiments` 를 쓰는 곳은 `CalculateSentiment` 하나 — 화면이 더 부르지 않는 `GET /market-intelligence/:symbol/dashboard` 요청 때만 돌아,
표에 2026-11-16 XRP 한 행만 남아 있었다. 읽는 곳은 신선도 검사가 없었다:
코치 단타 판단(`judgeSymbols` → `modeDecision` 심리 문턱 · 코인이면 없을 때 `missing: sentiment`) · 원장 재료 · BTC 국면(`detectMarketRegime`) · 해설 사실.
그래서 단타 판단은 늘 심리가 빠졌고, 국면 · 해설은 보름 지난 값을 지금 값처럼 썼다.

**기능을 지우지 않는다** — 심리는 `rule-ic@1` 1차 검정 항목(단타 `sentiment` · 장기 `sentiment`)이고 라이브 원장이 서버 계산값 원문(`[live] sentiment 원문`)을 재야 한다.
정기 계산이 정당하다: 대상 30여 종목 · 매시 · 거래소 일봉 한 번씩(페이서 안) · 저장은 한 문장.

**입력 출처.** 시세(현재가 · 전일 대비 · 당일 고저 · 24시간 거래대금)는 저장 값(`market_assets` — 매분 거래소 시세 그대로)을 쓴다.
일봉 거래대금 7개는 저장 일봉(`price_history`)에 거래대금 열이 없어 거래소에서 받는다 — 종가 × 수량으로 대신하면 원문 점수와 달라진다(요청 시 계산과 같은 점수여야 한다).
공포탐욕은 회차에 한 번(같은 원천).

msa §1: ① `market`(심리 주인) — 코치는 공개 API 로만 읽음 ② Express ③ `market_sentiments` 주인 = market · 표 변경 0 ④ BFF 무변경.

## FR

| FR | 내용 | 상태 |
|---|---|---|
| FR-1 | 점수 함수 하나 `sentimentRecordOf` — 요청 시 계산 · 정기 계산이 같이 쓴다(산술 · 가중 · 원문 7일 분모 무변경) · `sentimentInputsUsable`(가격 > 0 · 칸 유한 · 일봉 거래대금 합 > 0) | done |
| FR-2 | `RefreshCryptoSentiments` — 대상 = 국면 기준(BTC) ∪ 코인 판단 유니버스(`SRV-REQ-068`) ∪ 관심 ∪ 보유. 저장 시세가 최대 나이보다 오래됨 · 쓸 수 없는 입력은 건너뜀 · 일봉 실패는 그 종목만 · 공포탐욕 실패면 셋으로 · 저장은 `createMany` 한 문장 | done |
| FR-3 | 워커 `crypto-sentiment-refresh` — 매시 :07 · 부팅 · 놓친 회차(`catchUp`) · 스케줄러 락 → 실행 원장(`collector_run`) 한 행 | done |
| FR-4 | 신선도 — market 공개 API `latestSentiments` · `latestSentiment` 가 `SENTIMENT_MAX_AGE_MINUTES`(10~1440, 기본 120)보다 오래된 행을 주지 않는다 → 코치 쪽은 "없는 재료" | done |
| FR-5 | `findLatestMany(symbols, since)` 를 `unnest … LATERAL … LIMIT 1` 로(인덱스 `(symbol, calculated_at)` 역방향, 0.075ms) — Prisma `distinct` 는 이력 전체를 Node 로 옮긴다 | done |
| FR-6 | 시간대 없는 UTC 열을 날짜 인자로 비교하면 세션 시간대로 **9시간 어긋난다**(실측 — 경계 시험이 9시간 이동에서만 맞음) → `::timestamptz AT TIME ZONE 'UTC'` 로 내려 비교. 같은 꼴 `forwardReturnsByBucket` 도 | done |

## Acceptance Criteria

- [x] 정기 계산 시험(대상 합집합 · 한 문장 · 공포탐욕 1회 · 같은 함수 점수 · 최대 나이 경계 정확히 허용 / 1ms 넘음 거절 · null 가격 · 일봉 실패 · 유니버스 실패 · 공포탐욕 실패) · 입력 경계 7칸 · 공개 API 가 최대 나이로 자른 시각을 넘김
- [x] 기존 요청 시 계산 시험 그대로 통과(점수 · 저장 값 동일)
- [x] 실DB 읽기 — `findLatestMany` 옛 창에서 XRP 11-16 행 · 120분 창 0행 · 경계 같음 1 · +1ms 0 · EXPLAIN 인덱스 역방향
- [x] 드라이런(저장 가로챔) — 30종목 30행 · 건너뜀 0 · 실패 0 · 8.5초(다른 프로세스와 한도를 나눠 429 재시도 6 — 서버 안에서는 같은 페이서)
- [ ] 운영 재기동 뒤 `collector_run` `crypto-sentiment-refresh` 매시 ok · 단타 판단 `missing` 에서 sentiment 사라짐

보존: 매시 ~35행 → 연 30만 행(행 ~150B). 정리 작업은 두지 않는다 — 심리 구간 사후 수익률(`forwardReturnsByBucket`)이 이력을 하루 1표본으로 쓴다.

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-12-02 | 신규 · FR-1~6 구현 · 실DB 읽기 · 드라이런(`fix/srv-req-067-069-coin-judgment-inputs`, 루트 `requirements/specs/in-progress/F010-coin-judgment-inputs-slice.md`) |
