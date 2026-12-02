---
id: FC-REQ-008
feature: F010
area: forecast
kind: DATA
title: "F010 슬라이스 1 — 규칙 항목별 IC: 사전등록 · 긴 이력(일봉 2017~ · 공포탐욕 · 테이커 · 대형 체결 1년) · 삼중 장벽 라벨 · 블록 부트스트랩"
priority: high
created: 2026-09-29
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §6-3 · §6-4 · §10
---

## Summary

코치 규칙 점수(`salt-server` `makeModeDecision`)의 항목이 **규칙이 뜻하는 방향으로** 이후 수익률의 종목 간 순위를 맞히는지 잰다.
가중은 전부 손으로 정했고 한 번도 채점된 적이 없다. 판정 규칙은 결과를 보기 전에 **사전등록**으로 고정했다
(`salt-forecast/preregistration/2026-09-27-rule-ic.toml`, 커밋 `836018b`). 과거로 잴 수 있는 항목은 지금 백테스트하고,
못 재는 항목(단타 1시간봉 RSI · 업비트 대형 체결 원문)은 서버 원장(`SRV-REQ-024` FR-178)이 8주 쌓인 뒤 같은 프로토콜로 잰다.

사용자 결정(2026-09-27): 고래 신호는 **가중을 먼저 올리지 않고 긴 이력으로 IC 를 잰 뒤** 근거가 나오면 올린다. 대형 체결 이력은 **1년**(4년치는 수백 GB).
공포탐욕 전체 이력 · 일봉 2017년부터는 가벼워서 같이 받았다.

## FR

| FR | 내용 |
|---|---|
| FR-1 | 사전등록 — TOML 파일을 `forecast.preregistration` 에 한 번 쓴다(키 · 등록일 · git sha · 원문 sha256 · 내용). 같은 키에 다른 내용이면 작업이 실패한다. UPDATE 는 트리거가 막는다 |
| FR-2 | 공포탐욕 전체 이력(alternative.me `limit=0`, 2018-02~) → `series_point(alternative_me, fear_greed)`. available_at = 관측 + 1시간(보수). 0 은 유효값이다(서버 원문의 falsy 버그를 여기서 되풀이하지 않는다) |
| FR-3 | 대형 체결 이력 — 바이낸스 현물 aggTrades 일 덤프(`data.binance.vision`)를 받아 3.5만 달러(≈5천만원) 이상 테이커 매수 · 매도 합 · 건수만 남기고 원문은 버린다. `.CHECKSUM` 대조. 대상 = 업비트 거래대금 상위 30 ∩ 바이낸스 USDT 현물. 날짜를 최신부터 거꾸로(끊겨도 최근 단면이 온전) · 재시작 가능 · 기본 1년 |
| FR-4 | 바이낸스 현물 kline 9번 칸(테이커 매수 수량) → `taker_buy_ratio:<base>` — 같은 응답에서 뽑는다(추가 호출 없음). 거래량 0 이면 없음. `ingest_market --since` 로 2017-08 부터 다시 받는다 |
| FR-5 | 규칙 재현 `domain/rule_items.py` — `mode-decision@1` 그대로(단순 합 RSI · `losses \|\| 1` · 공포탐욕 0 무시 · 오늘 포함 7일 거래대금 평균). 항목 기여(가점 · 감점, 재료 없으면 NaN) 행렬. 서버 특성화 테스트와 같은 값을 주장하는 테스트 |
| FR-6 | 라벨 — 고정 지평 로그수익률 · 삼중 장벽(+2σ_h · −1σ_h · 수직 h, σ = EWMA λ 0.94 과거만, 같은 날 둘 다면 하단, 수직 종가가 없으면 라벨 없음). 라벨은 저장하지 않는다 — as_of 로 다시 만든다 |
| FR-7 | IC — 날짜별 종목 간 스피어만(동점 평균 순위, 종목 < 20 이면 제외) → 평균 · 이동 블록 부트스트랩 95% CI(블록 max(7, 2h) · 2000회 · 시드 고정). 공포탐욕은 시계열 IC(동일가중 시장 지평 수익률). 판정 `keep` · `reverse` · `zero_weight` · `insufficient`(날짜 < 250). 국면(BTC 200일선 위 · 아래)별 요약은 탐색 |
| FR-8 | `forecast.rule_ic` 에 실행마다 쌓는다(덮지 않음) + 리포트 `reports/rule-ic-rule-ic-1-<date>.md`(1차 판정표 먼저, 탐색 전부 — 선별 없음) |
| FR-9 | 규칙 재현이 버전을 따른다 — `contributions(version=)` `@1`(기본, 사전등록이 잰 것) · `@2`(서버 FR-179). 서버 특성화 값과 같은 테스트. 라이브 원장 IC 가 같은 규칙으로 비교한다 |

## 데이터 계약 (`DB-REQ-029` FR-19)

- `forecast.preregistration` · `forecast.rule_ic` — 마이그레이션 `20260929100000_judgment_ledger_rule_ic`(추가만)
- 서버는 이번 슬라이스에서 두 표를 읽지 않는다. 가중 변경은 **코드 커밋**으로 한다(리뷰 가능하게) — 표가 자동으로 서버 가중을 바꾸지 않는다
- 원장 `public.judgment_ledger` 는 서버가 쓰고 여기서 읽는다(`db-contract.md` §1 의 public 읽기)

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 라이브 원장 IC(단타 1시간 RSI · 업비트 고래 · 서버 심리 원문) | 원장이 오늘 시작했다. 사전등록이 첫 확인일을 2026-11-23 으로 못 박았다 | 2026-11-23 |
| 다중 비교 보정(BY-FDR) · DSR | 1차 검정 10개만 판정에 쓴다. 탐색 표는 참고 | 부분 닫힘 — `FC-REQ-011` 부차 기록(탐색표 37/94 BY 통과). `rule_ic` 작업 · 1차 판정은 그대로 |
| 생존 편향 — 상장폐지 종목 | 업비트 API 는 지금 상장된 마켓만 준다. 폐지 종목 일봉 원천이 없다 | 상폐 백필(리서치 §10 슬라이스 7) |
| 대형 체결 1년 이전 | 사용자 결정 — 용량 | 1년 IC 가 경계선이면 재검토 |
| 문턱 재추정(후보 70 · 관망 50) | 사전등록이 다루지 않았다 — 표본 안에서 고르면 엿보기다. @2 는 부호 · 가중만 바꿨다 | 라이브 원장 IC(2026-11-23) 뒤 사전등록 `rule-ic@2` |

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-10-29 | 전수 조사 정정 — BY-FDR · DSR 닫힘 조건(슬라이스 4 끝남 → 부분 닫힘) |
| 2026-11-11 | `feat/f017-s2-checks-plain-line`: `domain/panel.py` `Panel.open` 선택 열(기본 None — 기존 생성자 그대로) · `scoring/rule_ic_kr.py` 생성자 맞춤. `rule-ic-kr@1` 결과 불변(테스트 통과). 주인 REQ 는 `FC-REQ-028` · DB `DB-REQ-043` |
| 2026-11-11 | F017 v2 단계 5 — `domain/panel.build_panel` 에 `step`(기본 하루, 3600 = 1시간). 일봉 호출 결과 변화 0 |
| 2026-12-02 | 파일만 걸침(`fix/fc-req-030-ledger-pending-bar`, 주인 `FC-REQ-030`) — `jobs/backfill_whale.py` — 덤프 원천 상태를 `mark_attempts` 로(하루 · 종목 한 칸 실패가 전체 실패이던 것). 집계 무변경 |
