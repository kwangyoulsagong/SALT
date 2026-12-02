---
id: FC-REQ-030
feature: F010
area: forecast
kind: FIX
title: "라이브 원장 늦은 봉 · 소스 부분 실패 기록 · 바이낸스 현물 대상"
priority: high
created: 2026-12-02
source: requirements/specs/in-progress/OPS-006-collect-monitor-app.md
---

## Summary

수집 모니터(`OPS-006`)의 첫 알림 — 예측 F1(작업) · F2(원천) · F3(점검) — 을 따라간 결함 셋. 사용자 결정 "베스트케이스로"(2026-12-02).

1. **라이브 원장이 매일 멈춤** — `target_weight_live` 가 12-01 08:34 실행부터 `LedgerMismatch`. 맥 수면으로 일봉 수집 사슬이 40시간 걸려
   업비트 1d KRW-BTC · ETH 의 11-30 09:00 KST 봉이 12-02 08:43 에야 들어왔다. 그 사이 `outcome_rows` 가 t+7 봉이 "아직 안 온" 주를
   `missing_bar` 로 **불변 원장에** 박았고, 봉이 들어온 뒤 다시 계산하면 `late` 라 매 실행 대조가 갈렸다. 비중(`weight_rows`)은 이미
   봉 · σ 가 없으면 미루고 있었다 — 결과만 그 규칙이 없었다.
2. **원천 상태가 부분 실패를 전체 실패로 적음** — `ingest_market` · `ingest_search` 가 `ok=not failed` 로 적어 항목 하나만 실패해도
   소스 전체가 실패, `last_success_at` 이 영영 비었다(바이낸스 234 중 44 · 데이터랩 287 중 1). 업비트 일봉(`ingest_prices`)은 처음부터
   "전부 실패일 때만 실패"였다. 같은 모양이 `events`(FRED 발표 두 종류) · `backfill_whale` 에도.
3. **바이낸스 현물 일봉을 선물 전용 종목에 물음** — 대상이 `업비트 ∩ 선물` 이라 현물이 없는 종목(AKT · ARX · BSV …)이 매일 400.

## FR

| FR | 내용 | 상태 |
|---|---|---|
| FR-1 | `scoring/target_weight_live.outcome_rows` — t+7 봉이 없는 종목이 **as_of 까지의 봉으로 t+7 에 닿지 않았으면**(그 종목 마지막 봉 < t+7) 쓰지 않고 그 목표를 멈춘다(뒷주는 앞주 흘러간 비중이 필요). t+7 뒤 봉이 as_of 안에 있을 때만 `missing_bar`(진짜 구멍) | done |
| FR-2 | 경계 표 시험 — 수집 늦음(ETH · BTC) · 진짜 구멍 · 뒤 봉이 as_of 뒤에만(미래로 구멍 판정 금지) · 정상 · 앞주 미정이면 뒷주 0 · 늦게 들어온 뒤 결과 = 처음부터 있던 결과 | done |
| FR-3 | `source_status` 판정 한 곳 `domain/source_status.source_result` — **전부 실패했을 때만 실패**, 부분 실패는 성공 + `last_error` "부분 실패 n/m: …", 시도 없이 적힌 실패(키 없음)는 전체 실패. `store.runs.mark_attempts` 로 `ingest_market` · `ingest_search` · `ingest_prices` · `events` · `backfill_whale` 다섯 곳 통일. 데이터랩 401/403 중단은 전체 실패 | done |
| FR-4 | `mark_source` — 성공이면 `last_error` = 이번 회차 메모(깨끗하면 NULL — 지난 실패 문구가 남아 지금도 실패처럼 읽히지 않게). `last_failure_at` 은 마지막 전체 실패 시각 그대로. DDL 변경 0 | done |
| FR-5 | `ingest/binance.spot_bases` — 현물 `exchangeInfo?symbolStatus=TRADING`(18MB → 2.6MB) 의 USDT · 거래 중 · 현물 허용만. 현물 일봉 대상 = 업비트 ∩ 선물 ∩ 현물. 녹화 픽스처(필요한 칸만) | done |
| FR-6 | 문서 — `security-sources.md` 데이터랩 "키 대기" → "키 있음 · 수집 꺼짐(`FC-REQ-017` FR-6)" · 바이낸스 현물 행 · `data-pipeline.md` §3 source_status 규칙 | done |
| FR-7 | 운영 정리(사용자 손 — 이 REQ 는 DB 를 쓰지 않는다) — 잘못 박힌 원장 5행 삭제 · `kis_hourly` 죽은 행. SQL 은 체크리스트 | 대기(사용자) |

## Acceptance Criteria

- [x] 늦은 봉으로는 원장 결과가 쓰이지 않는다 — 시험 5 경계 + 변이(판정 줄을 끄면 5 실패)
- [x] 원장 5행을 지웠다고 치면 대조 통과 · 11-23 주 5행이 `late` 로 다시 쓰인다(읽기 전용 모의 — 체크리스트)
- [x] 부분 실패는 성공 시각을 찍는다 — 경계 표 9 · 실제 Postgres 시험(테스트 소스 이름, 지움)
- [x] 바이낸스 현물 대상에 선물 전용 종목 0 — 픽스처 시험 · dry-run 실측(체크리스트)
- [ ] 사용자 삭제 뒤 다음 매일 배치에서 `target_weight_live` ok · `binance` `last_success_at` 찍힘 — 체크리스트 미검증 표

## 계약 영향

- DB DDL 0 · 뷰 0. `source_status.last_error` 의 뜻만 바뀜(성공 회차에도 부분 실패 메모) — 읽는 곳: 수집 모니터 F2 는 `last_success_at` 만 읽는다(`ops/collect-monitor/sql/f2.sql`), 서버 읽기 0
- 원장 불변 규칙 그대로 — 쓰는 시점만 늦춘다

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-12-02 | 신규 → in-progress(`fix/fc-req-030-ledger-pending-bar`) — FR-1~6 구현. FR-7 은 사용자 수동 SQL 대기. 루트 `requirements/specs/in-progress/F010-ledger-pending-bar-slice.md` |
