---
id: FC-REQ-029
title: 예측 > 밸류에이션 밴드 적립 > 지표, 검산, 관문 기능 정의
feature: F003
area: forecast
kind: FUNC
priority: medium
created: 2026-11-19
source: requirements/specs/in-progress/F003-v2-band-accumulation-global-plan.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

BTC MVRV Z 와 코스피 PER 밴드 적립 배수의 계산과 검산을 정의한다.

매일 지표와 밴드를 내고, 밴드 적립이 정액 적립보다 확실히 나았을 때만 화면 배수를 바꾼다. 금액 계산은 서버가 한다.

---

## Feature Description

### 원천과 지표

| 항목 | 정의 |
|---|---|
| 원천 | Coin Metrics `CapMrktCurUSD`, `PriceUSD` / ECOS 코스피 PER, 배당(월), 지수(일) |
| 갱신 | 통째 교체, `ingest_market --only ecos` |
| BTC | MVRV Z(확장 창 표준편차) |
| 코스피 | PER 월 사이 추정과 백분위(그때 알던 월값만). 화면에 "추정" 표시 |
| 코스피 신선도 | 130일 |
| 김치 프리미엄 | 세 값이 3일 안일 때 |
| 사전등록 | `band-accumulation@2` |

---

### 검산과 관문

| 항목 | 값 |
|---|---|
| 결정 | 매주 월요일, 52주 라벨, 닫힌 주만 |
| 성적 E | 배수 가중 − 정액 |
| CI | 52주 블록 부트스트랩 90%(2000회, seed 20261119) |
| 관문 | 닫힌 주 260 이상이고 90% 하한 > 0 |
| 못 넘음 | 화면 배수 1.0 과 사유 |
| 실패 사례 | 싸다·비싸다·중립 이상 틀림, 26주 묶음, 상위 3건과 전체 수 |

---

### 첫 결과 (2026-11-19)

| 자산 | 닫힌 주 | E | 90% 구간 | 관문 |
|---|---|---|---|---|
| BTC | 748 | +11.5%p | −20.3 ~ +41.8%p | `not_better_than_flat` |
| 코스피 | 874 | −0.5%p | −3.2 ~ +2.5%p | `not_better_than_flat` |

---

### 저장

| 항목 | 내용 |
|---|---|
| 표 | `accumulation_band`(자산 × 결정일 × 키). 밴드 표 `bands` 포함 |
| 뷰 | `v_accumulation_band`, 주별 `v_accumulation_band_week` |
| 실행 | `ops/daily.sh` 끝의 `accumulation_band` |
| 리포트 | `reports/band-accumulation-<키>-<날짜>.md` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7 이 파일
- **2026-11-26**: 서버가 밴드 뷰를 그대로 읽음
- **2026-11-19**: 작성, FR-1~7 완료, 사전등록 @1 에서 @2(`0a055faf`, `da2d6cfa`)
