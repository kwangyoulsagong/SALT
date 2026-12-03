---
id: FC-REQ-040
split_from: FC-REQ-010
title: 예측 > 국면 > 국면 스키마 정의
feature: F010
area: forecast
kind: DATA
priority: high
created: 2026-09-29
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §4 · §6-3 3단계 · §10 슬라이스 2
labels: [스키마 정의, forecast]
revised: 2026-12-03
---

## Summary

국면 행 표와 베타 열을 정의한다.

서버는 BTC 최신 한 행 뷰와 변동성 뷰를 읽는다.

---

## Data Definition

### forecast.market_regime

| 컬럼 | 설명 |
|---|---|
| `symbol`, `as_of`, `last_bar_at` | 키와 마지막 봉 |
| `close`, `sma_200d`, `trend_open` | 200일선 |
| `hmm_p_high`, `hmm_fit_at`, `hmm_sigma_low`, `hmm_sigma_high` | HMM |
| `drawdown_365d`, `vol_ewma` | 낙폭과 연 σ |
| `gate_key`, `gate_open`, `event_factor` | 채택 게이트와 이벤트 계수 |
| `next_event_kind`, `next_event_at`, `prereg_key`, `computed_at` | 다음 일정과 등록 키 |

---

### 뷰와 열

| 이름 | 내용 |
|---|---|
| `v_market_regime` | BTC 최신 한 행 |
| `realized_vol.btc_beta`, `v_realized_vol` | 베타 열 |

- 백테스트 결과는 표에 쓰지 않고 리포트로만 남긴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7 이 파일 · FR-8~9 FC-REQ-039 · 데이터 계약 FC-REQ-040 (DB-REQ-029 FR-20) · 사전등록 TOML 머리 주석의 FC-REQ-009 표기는 이 REQ 를 뜻함
