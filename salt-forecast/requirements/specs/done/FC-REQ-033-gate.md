---
id: FC-REQ-033
split_from: FC-REQ-001
title: 예측 > 코인 전망 > 노출 게이트 기능 정의
feature: F008
area: forecast
kind: FUNC
priority: high
created: 2026-09-23
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

코인 전망 카드를 보일지 정하는 게이트를 정의한다.

최근 채점 결과가 표본, 기준 대비 성적, 커버리지, 폭, 신선도 조건을 통과해야 카드를 연다.

---

## Feature Description

### 판정 재료

| 조건 | 값 |
|---|---|
| 판정 창 | 최근 52개 점수 |
| 최소 표본 | 26 |
| 라이브 점수만으로 판정 | 주 격자 `as_of` 52개가 쌓인 뒤 |
| 90% 범위 커버리지 | 80% ~ 97% |
| 기준 대비 | pinball 손실이 기준보다 낫고, 개선의 부트스트랩 95% 하한이 0보다 커야 한다 |
| 폭 | 기준 모델 폭과 비교한다 |
| 신선도 | 시세가 오래되면 막는다 |

- 라이브 표본은 월요일 00:00 UTC `as_of` 만 센다.
- 매일 쓰는 라이브 예측은 계속 채점하고, 카드는 최신 예측을 보인다.
- 변동 범위 게이트(`range_renderable`, `range_blocked_reason`)는 따로 판정한다(FC-REQ-034).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~2 이 파일 · FR-3~7, FR-9, FR-10 FC-REQ-032 · FR-8, FR-11 FC-REQ-033 · FR-1 의 프로젝트 구조는 salt-forecast 규칙 문서
