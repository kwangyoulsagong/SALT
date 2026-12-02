---
id: FC-REQ-005
feature: F008
area: forecast
kind: DATA
title: "F008 슬라이스 22 — 주요 사건(코인): 거시 일정 캘린더 · 선반영도 · 사건 뒤 반응 통계"
priority: high
created: 2026-09-24
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

원래 슬라이스 22 는 DART · EDGAR 공시(주식) 규칙 분류였다. 사용자 결정으로 범위가 **코인(BTC) 중심 · 주식 TBA ·
업비트 공지 안 씀**이 되면서, 코인에 반복적으로 오고 **무료로 시점 고정**이 되는 사건은 **미국 거시 일정** 셋이다.
이 슬라이스는 그 셋의 일정 · 발표 전 선반영도 · 발표 뒤 BTC 반응 분포를 워크포워드로 쌓는다.

"호재 · 악재"는 우리가 판정하지 않는다(FEATURE-008 FR-31). 거시 발표는 **예상 대비 서프라이즈**가 있어야
방향 해석이 되는데, 컨센서스는 무료 소스가 없다 — 그래서 **움직임의 크기와 분포**만 사실로 보인다.

## FR

| FR | 내용 | FEATURE-008 |
|---|---|---|
| FR-1 | 일정 수집 — CPI(FRED release 10) · 고용보고서(release 50) 발표일(**미래 예정일 포함**) · FOMC 결정일(연준 공식 일정 페이지, 2일 회의의 둘째 날 · 비정례 제외) | FR-29 |
| FR-2 | 발표 시각 — CPI · 고용 08:30 ET, FOMC 14:00 ET(서머타임 반영). `announced_at` = 발표 7일 전(보수 추정 — 두 일정 모두 1년 전에 공개되지만 공개 시각 원문이 없다) | FR-29 · `time-and-leakage.md` §1 |
| FR-3 | 반응 — 기준 = 발표 **전에 닫힌** 마지막 일봉 종가. 1 · 5 · 20일 수익률(발표가 든 봉부터), 선반영도 = 발표 전 5일 수익률 · 직전 3일 / 그 앞 20일 거래량 비 | FR-28 · FR-30 |
| FR-4 | 반응 통계(워크포워드) — `as_of` 에 **창이 닫힌** 사건만. 분위수(5 · 25 · 50 · 75 · 95) · 오른 비율 · 표본 · 같은 기간 **평소 날**의 같은 기간 수익률 분포(기준) · 움직임 크기 비(사건 |r| 중앙값 / 평소 |r| 중앙값) | FR-30 |
| FR-5 | 빗나간 때 — 각 과거 사건을 **그 사건 전까지의** 통계 90% 범위로 채점해 밖이면 기록. 최근 3건 | FR-30 · 공통 수용 기준 1 |
| FR-6 | 게이트 — 표본 < 10 이면 `insufficient_sample`, 빗나간 때 0건이면 `failure_cases_missing`. 막히면 분포를 싣지 않는다 | FR-30 |
| FR-7 | 멱등 — 같은 일정 · 같은 as_of 두 번 = 1행. 연준 페이지 구조가 바뀌어 0건이면 **실패로 기록**(조용히 비우지 않는다) | FR-26 |
| FR-8 | 매일 배치(`ops/daily.sh`)에 붙는다 | — |

## 데이터 계약 (`DB-REQ-029` FR-14 · FR-15)

- `forecast.scheduled_event(kind, event_at, announced_at, source, source_ref)`
- `forecast.event_reaction(kind, event_at, symbol, …)` · `forecast.event_reaction_stats(kind, symbol, horizon_days, as_of, …)`
- `forecast.v_event_card` — 앞으로 35일 안의 일정 × 종목별 최신 통계

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| DART · EDGAR 공시 분류 | 주식 TBA(사용자 결정 2026-09-23) | 주식 재개 시 |
| 서프라이즈(예상 대비) | 무료 컨센서스 소스 없음 | 소스 확보 시 |
| 토큰 언락 · 거래소 공지 | 업비트 공지 안 씀(사용자 결정), 언락은 수동 입력만 | 수동 입력 화면 |
| 사건을 전망 피처로 | 채택은 채점이 정한다(FR-54) | 도전자 실험 재개 시 |
| BTC 외 종목 | 화면 초점이 BTC. 계산은 종목 목록 설정으로 늘릴 수 있다 | 필요 시 |

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-11-12 | F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — `store/tables.py` 에 소식 태그 표 셋(`news_kind_dict` · `news_reaction_stat` · `news_pre_move`) 선언 — 스키마 계약 테스트가 실 DB 와 대조. 사건 반응(일정) 표는 그대로 |
| 2026-11-02 | F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): `domain/events` · `store/events` · `jobs/events` 를 국내로 넓혔다 — 종류 4 · KST 발표 시각 · 규칙 종류 30일 전 · 끊김 `break_cum` · 사건 종목 키(`FC-REQ-021` · `DB-REQ-034`). 코인 묶음 결과 무변화(`ref_bar_open` 식 · `_closed_by` 조건은 업비트 봉에서 전과 같다) |
| 2026-11-09 | `tables.py` 에 `move_beta` 선언(F016 단계 C `FC-REQ-027`) — 사건 표 무변경 |
| 2026-11-11 | `feat/f017-s2-checks-plain-line`: `store/tables.py` 에 표 선언 `base_rate_stat` · `base_rate_trigger` · `trade_check_outcome`(스키마 대조 테스트 통과). 거시 일정 표 무변경. 주인 REQ 는 `FC-REQ-028` · DB `DB-REQ-043` |
| 2026-11-11 | F017 v2 단계 4 등급(`feat/f017-s4-grade`) — 이 REQ 머리 주석 파일 `salt-forecast/src/salt_forecast/store/tables.py` 에 걸린 몫: 손 선언 표 `judgment_tier` 추가(스키마 계약 테스트가 DB 와 대조). 사건 표 선언은 그대로. 주인 `FC-REQ-028` FR-6. 루트 슬라이스 `F017-v2-stage4-tier-slice.md` |
| 2026-11-11 | F017 v2 단계 5 — `store/tables.py` 에 단타 확률 표 셋 선언(이 REQ 표 변경 0, 머리 주석 주인) |
| 2026-11-16 | F017 v4 순서 3a 짝(루트 `requirements/specs/in-progress/F017-v4-stage3-intraday-slice.md`) — `store/tables.py`(머리 주인) `base_rate_stat.horizon_unit` 선언 — 이 REQ 표 변경 0 |
| 2026-11-16 | F017 v4 순서 4 짝(루트 `requirements/specs/in-progress/F017-v4-stage4-experiment-slice.md`) — `store/tables.py`(머리 주인)에 예측 실험 표 넷 선언(`DB-REQ-043` FR-14) — 사건 일정 · 반응 표 무변경 |
| 2026-11-16 | F017 v4 순서 5 짝(루트 `requirements/specs/in-progress/F017-v4-stage5-ontology-slice.md`) — `store/tables.py`(머리 주인)에 온톨로지 표 여섯 · 채점 표 하나 선언(`FC-REQ-022` · `DB-REQ-043` FR-15) — 사건 일정 · 반응 표 무변경 |
| 2026-11-17 | F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — 짝 — `events` 국내 묶음에 종목 실적 · `reaction` 에 기준 시각(`anchor`, `event_at` 보다 늦으면 예외) 인자 |
| 2026-11-21 | 날마다 다른 국내 장 시간 짝(`fix/fc-kr-shifted-session`, 주인 `FC-REQ-009`) — `domain/events.py` 머리 주석만 — 국내 일봉 닫힘 시각이 날마다 다르다(`krx_close_available`). 동작 무변경 |
| 2026-12-02 | 파일만 걸침(`fix/fc-req-030-ledger-pending-bar`, 주인 `FC-REQ-030`) — `jobs/events.py` — 일정 원천 상태를 `mark_attempts` 로(FRED 발표 두 종류 중 하나만 실패해도 소스 전체를 실패로 적던 것). 일정 · 반응 계산 무변경 |
