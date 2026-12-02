# SRV-REQ-069 체크리스트 — 코인 시장 심리 정기 계산 · 신선도

| 항목 | 결과 | 근거 |
|---|---|---|
| 시험 | 7/7 | `src/market/application/__tests__/refreshCryptoSentiments.test.ts`(대상 · 한 문장 · 공포탐욕 1회 · 같은 함수 · 최대 나이 경계 · 실패 셋 · 입력 경계 7칸 · 공개 API 신선도) |
| 요청 시 계산 | 무변경 | `market.test.ts` `CalculateSentiment` 2건 그대로 통과(점수 · 저장 값) |
| 서버 전체 | 통과 | `npm test` 2073 · `lint` · `build` · `test:layer-check` · `noParallelRowWrites`(저장은 `createMany` 한 문장) · `scheduler.test` |
| 실DB 읽기 | 충족 | `findLatestMany`: 옛 창 XRP 11-16 행 · 120분 창 0 · 경계 같음 1 · +1ms 0. 고치기 전엔 9시간 이동에서만 맞았다(세션 시간대) |
| 실행 계획 | 충족 | `EXPLAIN (ANALYZE, BUFFERS)` — Index Scan Backward `market_sentiments_symbol_calculated_at_idx` · 5종목 0.075ms · shared hit 5 |
| 드라이런 | 충족 | 같은 유스케이스, 저장만 가로챔 — 대상 30 · 30행 · 건너뜀 0 · 실패 0 · 공포탐욕 12 · 8.5초. 다른 프로세스(운영 서버)와 IP 한도를 나눠 일봉 429 재시도 6(전부 성공) — 서버 안에서는 같은 페이서 |
| 실행 원장 | 충족(코드) | 스케줄러 `schedule` · `runAtBootInOrder` 경유 → `collector_run` `crypto-sentiment-refresh` |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 운영 매시 회차 · 판단에서 sentiment 빠짐 사라짐 | 재기동 금지 · DB 쓰기 금지(시험 밖) | 머지 · 재기동 뒤 `collector_run` 에 매시 ok · 원장 `missing_data` 에서 sentiment 0 |
| 수집 모니터 수집기 줄 | `ops/` 는 이 작업 범위 밖 | `ops/collect-monitor/collectors.json` 에 `crypto-sentiment-refresh`(periodMin 60 · warnMin 130) 한 줄 — 후속 |
| 스테이블코인 심리 | 유니버스가 사전등록대로 스테이블코인을 빼지 않아 USDS 15(극단 공포)처럼 의미 없는 값이 남는다 — 판단 표본으로는 사전등록과 같게 둔다 | `rule-ic@2` 사전등록 때 결정 |
