---
id: FC-REQ-027
title: 예측 > 등락 분해 > β 와 평소 변동 계산 기능 정의
feature: F016
area: forecast
kind: DATA
priority: medium
created: 2026-11-06
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

등락 분해에 쓰는 β 와 평소 변동 σ 계산을 정의한다.

매일 한 번 종목별 β 를 내고 뷰 `v_move_beta_export` 로 서버에 넘긴다.

---

## Feature Description

### 국내 β

| 항목 | 정의 |
|---|---|
| 회귀 | 종목 일간 로그수익률 = a + β_시장 × 지수 + β_업종 × (업종 − 지수) |
| 창과 최소 표본 | 120 거래일, 60 |
| 사용 날짜 | 세 시계열 공통일. 끊김을 건너는 수익률 제외 |
| 업종 | 중분류 우선 |
| 업종 이력 부족 | 시장 한 요인만 |
| 표본 부족 | 행을 내지 않는다(서버는 β=1) |
| 지수 공개 시각 | 그날 마감 기준(수능일 17:00) |

---

### 코인 β

- `realized_vol.btc_beta`(90일)의 `as_of` 이하 최신 값을 그대로 옮긴다.

---

### 평소 변동

| 항목 | 값 |
|---|---|
| 정의 | 일간 단순수익률 표준편차 |
| 창과 최소 표본 | 60, 40 |

---

### 뷰와 실행

| 항목 | 내용 |
|---|---|
| `v_move_beta_export` | 종목, 자산군, 지수 β, 업종 β, σ, `as_of`, 표본 수. 사용자 정보 없음 |
| 작업 | `jobs/move_beta`, `ops/daily.sh` 의 `volatility` 뒤 |
| 원천 | `public.kr_sector_index_daily`, `kr_stock_master` |

- 예: 한 번 실행에 2,920종목, 국내 β 2,588, 업종 β 794, 코인 β 286.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 이 파일 · FR-4~6 FC-REQ-041
- **2026-11-21**: 지수 공개 시각을 그날 마감 기준으로
- **2026-11-12**: FR-4~6 주간 리포트, done
- **2026-11-09**: β 구현(단계 C), σ60 추가
- **2026-11-06**: 작성, 평가를 켜기 문턱에서 운영 모니터링으로 바꿈
