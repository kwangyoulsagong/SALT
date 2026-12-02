# SRV-REQ-068 체크리스트 — 코인 판단 대상 고정 유니버스

| 항목 | 결과 | 근거 |
|---|---|---|
| 규칙 시험 | 5/5 | `src/market/domain/__tests__/cryptoJudgmentUniverse.test.ts` |
| 유스케이스 · 수집 시험 | 7/7 | `src/market/application/__tests__/resolveCryptoJudgmentUniverse.test.ts`(하루 고정 · 빈 선택 · 실패 → 전날 · 끔 · 대형 체결 합집합 · 실패 내성) |
| 추적 자산 ACL | 3/3 | `src/coach/infrastructure/__tests__/trackedAssetAdapter.test.ts` — 관심 · 보유 0(지금 실상태)이어도 유니버스 |
| 서버 전체 | 통과 | `npm test` 2073 · `lint` · `build` · `test:layer-check` |
| 설정 위치 | 충족 | 대상 수 · 문턱 = `env`(`CRYPTO_JUDGMENT_UNIVERSE_TOP_N` · `CRYPTO_JUDGMENT_MIN_DAILY_BARS`) → `composition.ts` 한 곳. 코드 상수 0 |
| 실데이터 | 충족 | 지금 DB 로 30종목 · 후보 90 · 19ms(`USDT,EUL,TRUMP,BTC,VANA,XRP,WLFI,ETH,…,MON`) · `collectJudgmentMaterials` 30/30 가격 · 단타 빠진 재료 sentiment 30(아래 069 전) · whale_flow 11(대형 체결 수집이 유니버스를 더하는 코드는 아직 운영 서버에 없다) |
| 원장 | 무변경 | `PublishJudgmentLedger` 가 추적 목록을 그대로 읽는다 — 코인 행 · 자산군 열 · 불변 트리거 그대로 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 운영 원장 코인 행 ≥ 20/일 | 재기동 금지 · 다음 UTC 날 발행 | 머지 · 재기동 뒤 다음 날 `select count(distinct symbol) from judgment_ledger where asset_class='crypto' and as_of_date=…` · 예측 `ops_check` |
| 2026-11-21 ~ 12-02 빈 날 | 원장은 그날 재료로만 · 불변 — 되살릴 수 없다 | 닫히지 않음(라이브 IC 표본은 재기동 날부터) |
| LLM 배치 후보 증가 | 해설 · 한 줄 후보에 코인 ≤ 30 × 2 모드 — 회차 상한 · 하루 상한 그대로라 비용은 상한 안 | 한 주 뒤 `llm_usage` 확인 |

## 2026-12-02 스테이블코인 제외 · 통합 검증

| 항목 | 결과 | 근거 |
|---|---|---|
| 경계 시험 | 통과 | 빼고 다음 종목으로 N 채움 · 소문자 설정 · 빈 목록이면 옛 동작 |
| 실데이터 | 충족 | 거래대금 상위 30 중 USDT(1위) · USDS → 빠짐 |
| 6개 PR 합친 트리 | 서버 2108/2108 | 사용자 "결함 다 고치고 다 확인" 뒤 통합 검증 |

