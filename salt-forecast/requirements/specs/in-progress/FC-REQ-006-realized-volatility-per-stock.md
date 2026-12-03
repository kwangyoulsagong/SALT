---
id: FC-REQ-006
title: 예측 > 실현 변동성 > 종목별 변동성 계산 기능 정의
feature: F009
area: forecast
kind: DATA
priority: high
created: 2026-09-24
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

종목 실현 변동성을 매일 계산하는 동작을 정의한다.

일봉이 있는 종목 전부의 연율 변동성을 하루 한 번 계산해 사이즈 계산의 분모로 넘긴다. 채점에서 기준에 지면 값을 비우고 사유를 남긴다.

---

## Feature Description

### 계산

| 항목 | 정의 |
|---|---|
| 입력 | 업비트 일봉 종가 중 `available_at <= as_of` |
| `as_of` | UTC 자정으로 내림 |
| EWMA | 첫 30일 제곱 평균으로 시작, λ 0.94, 평균 0 |
| 연율 | √(σ² × 365) |
| 내보내는 값 | EWMA 하나 |
| GARCH(1,1) | 도전자. 채점 창 앞 500일 이상으로 적합(분산 목표, 격자 최대우도), 저장만 한다 |

---

### 채점과 게이트

- 마지막 180일의 다음 날 분산 예측을 QLIKE 로 채점한다. 비교는 EWMA, GARCH, 60일 이동 분산이다.

| 상황 | `blocked_reason` |
|---|---|
| 수익률 240일 미만 | `insufficient_history` |
| 마지막 봉이 3일 넘게 전 | `stale_prices` |
| EWMA 가 기준에 짐 | `no_skill_vs_baseline` |

- 막힌 종목도 행을 쓰고 `annualized` 는 NULL 이다.

---

### 실행과 읽기

| 항목 | 동작 |
|---|---|
| 실행 | `ops/daily.sh` 의 `volatility` 단계 |
| 다시 실행 | (`symbol`, `as_of`) upsert |
| 서버 | `annualized` 가 NULL 이거나 `as_of` 가 3일 넘으면 값 없음(SRV-REQ-038) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7, FR-9(GARCH 승격은 26주 라이브 뒤 판단) 이 파일 · FR-8 이 파일과 FC-REQ-042 · 데이터 계약 FC-REQ-042 (DB-REQ-031 FR-8)
- **2026-10-29**: 실행 순서 문장 정정
- **2026-09-24**: 작성
