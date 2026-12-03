---
id: FC-REQ-039
split_from: FC-REQ-010
title: 예측 > 국면 > 매일 국면 행과 BTC 베타 기능 정의
feature: F010
area: forecast
kind: DATA
priority: high
created: 2026-09-29
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §4 · §6-3 3단계 · §10 슬라이스 2
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

매일 BTC 국면 한 행과 종목별 BTC 베타를 만드는 동작을 정의한다.

백테스트와 같은 함수로 오늘의 국면 라벨을 계산한다. 게이트와 계수는 코드 상수라서 표가 서버 동작을 자동으로 바꾸지 않는다.

---

## Feature Description

### 국면 행

| 항목 | 동작 |
|---|---|
| 작업 | `jobs/market_regime`, `ops/daily.sh` 단계 |
| 저장 | `forecast.market_regime` |
| 계산 | 200일선, 그 달 적합 HMM 의 그날까지 필터, 365일 낙폭, EWMA 연 σ |
| 이벤트 | 알려진 일정의 다음 FOMC, CPI 만 |
| 서버 읽기 | 3일 넘으면 없음(SRV-REQ-024, SRV-REQ-038) |

---

### BTC 베타

| 항목 | 정의 |
|---|---|
| 계산 | `volatility` 작업이 90일 일 로그수익 OLS 기울기를 낸다 |
| 조건 | 연속한 두 봉만, 둘 다 있는 날이 60 미만이면 NULL |
| 저장 | `realized_vol.btc_beta` |

- `--symbols` 로 좁혀도 BTC 는 따로 읽는다.
- 등락 분해의 코인 β 로도 쓴다(FC-REQ-027).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7 이 파일 · FR-8~9 FC-REQ-039 · 데이터 계약 FC-REQ-040 (DB-REQ-029 FR-20) · 사전등록 TOML 머리 주석의 FC-REQ-009 표기는 이 REQ 를 뜻함
