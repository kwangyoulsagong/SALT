---
id: FC-REQ-001
title: 예측 > 코인 전망 > 일봉 수집 기능 정의
feature: F008
area: forecast
kind: FUNC
priority: high
created: 2026-09-23
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

코인 전망의 재료인 업비트 일봉 수집 동작을 정의한다.

업비트 원화 마켓 일봉을 `forecast.price_bar` 에 쌓는다. 처음에는 `--since` 로 과거를 백필하고, 그 뒤에는 새 봉만 더한다.

---

## Feature Description

### 수집

| 항목 | 동작 |
|---|---|
| 대상 | 업비트 원화 마켓 일봉 |
| 쓸 수 있게 된 시각(`available_at`) | 봉이 마감한 시각 |
| 과거 백필 | `--since` 로 시작일을 준다 |
| 다시 실행 | 같은 봉은 한 행만 남는다(upsert) |
| 실행 | `ops/daily.sh` 의 `ingest_prices` 단계 |

- 원천 상태는 전부 실패했을 때만 실패로 적는다(FC-REQ-030).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~2 이 파일 · FR-3~7, FR-9, FR-10 FC-REQ-001-02 · FR-8, FR-11 FC-REQ-001-03 · FR-1 의 프로젝트 구조는 salt-forecast 규칙 문서
- **2026-10-29**: FR-1~11 완료로 done
- **2026-10-23**: `CloseSeries` 에 원천 끊김(`breaks`) 추가
- **2026-10-20**: 성능 개선, 출력 동일
- **2026-10-08**: 달력을 `Schedule` 로 일반화(FC-REQ-009)
- **2026-09-28**: FR-11 라이브 표본을 주 격자만 셈
- **2026-09-23**: 작성
