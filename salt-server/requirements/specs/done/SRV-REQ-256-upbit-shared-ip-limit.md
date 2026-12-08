---
id: SRV-REQ-256
feature: F000
area: server
kind: FIX
title: "시세 > 업비트 조회 > 같은 IP 한도 나누기 기능 정의"
priority: low
labels: [기능 정의, 시세, 결함, 외부 한도]
created: 2026-12-08
---

## Summary

업비트 조회 출발 속도를 같은 맥의 예측 배치와 나눠 정의한다.

업비트 시세 한도(그룹별 초당 10건)는 IP 단위다. 서버 5건 + 예측 5건 = 10건으로 나눈다 — 둘이 겹쳐도 합이 한도를 넘지 않는다.

---

## Background

- 서버 로그 `Upbit 재시도 … 429`: 12-04 2,632 · 12-05 479 · 12-06 42 · 12-07 1,790 · 12-08(11시까지) 484번. 12-07 은 `/candles/days` 1,636 · `/candles/minutes/5` 154, 분은 5의 배수(:00 · :05 · :10 …)에 몰리고 장중(08 ~ 17시)에만
- 원인: 서버(`UpbitClient` 초당 8)와 예측(`upbit_requests_per_second` 8)이 각자 한도의 80% — 5분 경계에 서버 5분봉 수집(약 300종목 × 2건)과 예측 장중 수집(305종목)이 겹치면 합 16건
- 손실은 거의 없다 — 5일 동안 재시도 3회를 다 쓰고 429 로 실패한 호출 1건. 12-08 수집 점검 슬라이스의 "12-04 포기 105" 는 DNS 실패(`ENOTFOUND` 79 · 맥 깸 직후)였다. 비용은 재시도 호출 · 그 호출의 0.5 ~ 4초 지연

---

## 범위 · 결정

| 대안 | 실측(같은 160건 묶음, 떠 있는 서버 · 예측 옆) | 판단 |
|---|---|---|
| 응답 헤더 `Remaining-Req` 의 `sec=0` 이면 1초 쉬기(예측이 이미 하는 것) | 7회 429 합 50 vs 고정 37 · 혼잡 회차 3.5배 느림 | 버림 — 쉰 뒤 제 속도로 나가 다시 부딪힌다 |
| `sec=0` · 429 를 혼잡 신호로 간격 넓히기(AIMD) | 5회 429 합 24 vs 고정 33 · 혼잡 회차 3 ~ 4배 느림 | 버림 — 상대가 안 물러나면 수렴이 늦다 |
| **합 ≤ 한도로 고정 나누기** — 서버 5 + 예측 5 | 아래 Acceptance | 채택(사용자 2026-12-08) |

- 화면 · BFF 계약 무변경. 서버 5분 정기 수집은 약 76초 → 약 2분(5분 주기 안)
- 시장 요약 미니 차트는 저장된 5분봉 + 끝점 현재가로 그린다 — 나누면 찬 요청이 9건 × 200ms(쉴 때 1.85초 vs main 1.3 ~ 1.6초)였다. 저장 봉만 쓰면 맥이 잔 뒤 빈칸이 생기므로 창이 빠짐없고 이번 5분 회차 수집이 그 종목에 온 뒤(지금 봉이 있음) · 현재가 2분 안일 때만, 아니면 거래소(사용자 2026-12-08 "그게 베스트")
- 화면이 기다리는 차트 조회는 한도 줄에서 수집보다 먼저 나간다 — 나누기만 하면 수집 중 차트가 수집 요청 뒤에 서서 최대 약 1초(main 약 0.6초)를 기다렸다(실측, 사용자 2026-12-08 "베스트로")
- 짝: `salt-forecast/src/salt_forecast/config.py` 기본값 · 예측 규칙 `security-sources.md`(IP 단위 한도는 합) · `performance.md`

---

## Requirements

- FR-1: 서버 업비트 페이서는 그룹마다 초당 5건
- FR-2: 예측 업비트 페이서 기본값은 초당 5건
- FR-3: 두 값의 합이 한도(10) 이하인지 시험이 본다 — 한쪽만 올리면 실패
- FR-5: 시장 요약 스파크라인은 저장 5분봉 창(30개 · 지금 봉 포함)이 빠짐없고 현재가가 2분 안이면 마감 29점 + 끝점 현재가로 그린다. 아니면 거래소(1분 캐시) — 판정 `storedSparkline` 한 곳 · 저장 봉 조회 실패도 거래소
- FR-4: 차트용 조회(일봉 · 주봉 · 분봉)는 업비트 페이서에서 우선순위 0, 나머지는 1. 차트용 메서드를 부르는 곳은 화면 유스케이스(`GetChartData` · 시장 요약 스파크라인)뿐임을 시험이 본다

## Acceptance Criteria

- 두 프로세스가 동시에 같은 그룹을 부를 때 초당 5건씩의 429 가 8건씩보다 크게 적다 — 실측 두 프로세스 200건씩(합 400) 세 회씩 — 8건씩 135 · 133 · 138 · 5건씩 16 · 34 · 13(약 84% 줄음 · 남은 것은 떠 있는 서버 5분봉 따라잡기 회차와 겹친 세 번째 몫)
- 저장 봉으로 그린 미니 차트의 마감 점이 거래소에서 바로 받은 값과 같다 · 빈칸 종목은 거래소 값과 같다
- 수집 모양 부하 중 화면 차트 응답이 main(초당 8건 · 우선순위 없음)보다 길지 않다
- 머지 · 재기동 뒤 장중 하루 서버 로그 `Upbit 재시도 … 429` 가 12-04 · 12-07 대비 크게 준다

## Out of Scope

- 개발 중 세 번째 프로세스(스크립트)가 같은 IP 로 부르는 몫 — 한도 계산 밖

---

## Changelog

- **2026-12-08**: 새로 씀 · 구현 · done · 같은 날 FR-4(화면 차트 먼저) — 화면 실측에서 수집 중 차트 약 1초 · FR-5(요약 미니 차트 저장 봉) — 2회차 실측에서 요약 찬 요청 느려짐
- 구현: `salt-server/src/market/infrastructure/UpbitClient.ts` · `salt-server/src/market/infrastructure/__tests__/upbitSharedLimit.test.ts` · `upbitViewerPriority.test.ts` · `salt-server/src/market/domain/ports.ts` · `salt-server/src/market/domain/MarketSummary.ts` · `salt-server/src/market/application/GetMarketSummary.ts` · `salt-server/src/market/application/api/index.ts` · `salt-server/src/market/infrastructure/PrismaPriceHistoryRepository.ts` · `salt-server/src/market/domain/__tests__/marketSummary.test.ts` · `salt-server/src/market/application/__tests__/marketSummary.test.ts` · `salt-forecast/src/salt_forecast/config.py`
  - 검증: `salt-server/requirements/reports/checklists/SRV-REQ-256.md`
