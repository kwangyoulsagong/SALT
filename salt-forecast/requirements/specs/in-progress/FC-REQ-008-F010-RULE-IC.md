---
id: FC-REQ-008
title: 예측 > 규칙 IC > 긴 이력 수집 기능 정의
feature: F010
area: forecast
kind: DATA
priority: high
created: 2026-09-29
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §6-3 · §6-4 · §10
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

규칙 항목 IC 에 쓰는 긴 이력의 수집 동작을 정의한다.

공포탐욕 전체 이력, 대형 체결 1년, 테이커 매수 비율을 쌓는다.

---

## Feature Description

### 원천

| 원천 | 동작 |
|---|---|
| 공포탐욕(alternative.me) | 2018-02 부터 전체, `series_point(alternative_me, fear_greed)`, `available_at` 은 관측 + 1시간. 0 도 유효한 값 |
| 바이낸스 aggTrades 일 덤프 | 3.5만 달러 이상 테이커 매수, 매도 합과 건수만 남기고 원문은 버린다. `.CHECKSUM` 대조 |
| 바이낸스 현물 일봉 | 테이커 매수 수량으로 `taker_buy_ratio:<base>`, 거래량 0 이면 없음. 2017-08 부터 |

| 대형 체결 | 값 |
|---|---|
| 대상 | 업비트 거래대금 상위 30 중 바이낸스 USDT 현물에 있는 종목 |
| 기간 | 기본 1년, 최신 날짜부터 거꾸로, 다시 시작할 수 있다 |
| 실행 | `backfill_whale`(`ops/daily.sh`) |

- 원천 상태는 전부 실패했을 때만 실패로 적는다(FC-REQ-030).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2~4 이 파일 · FR-1, FR-5~9 FC-REQ-008-02 (DB-REQ-029 FR-19)
- **2026-12-02**: 덤프 원천 상태 부분 실패 규칙
- **2026-11-11**: 패널에 시가 열과 시간 간격 인자 추가, 결과 불변
- **2026-10-29**: BY-FDR 닫힘 조건 정정
- **2026-09-29**: 작성
