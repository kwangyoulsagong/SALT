---
id: FC-REQ-049
split_from: FC-REQ-020
title: 예측 > 국내 주식 정확도 > 척도와 보정 모델 기능 정의
feature: F011
area: forecast
kind: FUNC
priority: high
status: in-progress
created: 2026-10-09
source: requirements/reports/research/reports/국내 주식 코치 전망 설계.md · salt-forecast/requirements/specs/done/FC-REQ-009-kr-stock-daily-calendar.md "실력 감사"
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

국내 챔피언 모델의 위치, 척도, 보정, 승격 규칙을 정의한다.

챔피언은 `kr-har-range@0.1.0` 이다. 중앙값은 0 으로 고정하고 범위 HAR 척도를 보정해 구간을 낸다.

---

## Feature Description

### 모델

| 항목 | 정의 |
|---|---|
| 위치 | 중앙값 0(과거 드리프트를 배우지 않는다) |
| 척도 | HAR 다중 창(1주, 1개월, 3개월, 12개월), OHLC 범위 추정량, 유니버스 동일가중 시장 성분 |
| 학습 범위 | 2015-06-15 이후(±30% 체계) |
| 보정 | 정규화 풀링 CQR. 라벨 끝 ≤ `as_of` 엠바고 |
| 척도 채점 | QLIKE 로 따로 |
| 예측 시작 | `kr_daily` 는 `since` 로 필요한 구간만 계산 |

- 비교용 버전: `kr-har@0.1.0`, `kr-har-fhs@0.1.0`(σ̂ 와 시총 버킷 분위), `kr-har-mondrian@0.1.0`(σ̂ 3버킷, ACI γ 0.05), `kr-ens-baseline@0.1.0`(옛 백테스트 비교 행).

---

### 도전자 규칙

| 항목 | 규칙 |
|---|---|
| 챔피언 조건 | 위치 0, 1년 σ 정규 기준을 풀링 검정으로 이긴다 |
| 사전등록 | `kr-scale@1`, `kr-scale@2` |
| 선택 보정 | 구성 수로 α 를 나눈다(0.0125) |
| 확인 | 최근 창과 앞 104주(2022-10-31 ~ 2024-09-30) 모두 4기간 통과 |
| 리포트 | 시도한 구성을 전부 적는다 |

---

### 결과 (2026-10-20)

| 기간 | 최근 창 d̄ | 이전 창 d̄ |
|---|---|---|
| 1주 | +1.95% | +1.47% |
| 2주 | +1.67% | +1.42% |
| 3주 | +1.31% | +1.37% |
| 4주 | +1.15% | +1.22% |

- 플라시보 거짓 발견 6%, p 0.025.
- 꼬리(1주)는 위 5.8%, 아래 4.3%.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-2, FR-9 이 파일 · FR-7, FR-8(보류), FR-10 FC-REQ-048 · FR-6, FR-11~13, FR-15 FC-REQ-049 · FR-3~5, FR-14 FC-REQ-050 · 투자자 순매수는 피처로 쓰지 않음
