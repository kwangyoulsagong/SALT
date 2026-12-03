---
id: DB-REQ-018
feature: F004
area: db
kind: FUNC
title: "코치 > 저장 추천 > 보여 주는 조건 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

저장 추천 카드를 보여 주는 조건을 정의한다.

근거, 과거 적중률, 실패 사례가 모두 있고 성적 표본이 20건 이상이면 카드를 보여 주고, 아니면 오류 없이 막힌 이유를 돌려준다.

---

## Feature Description

### 조건

| 순서 | 확인 | 막힐 때 `blockedReason` |
|---|---|---|
| 1 | 저장한 이유(`reasons`)와 주요 요인(`topCandidateFactors`)이 둘 다 있다 | `reasons_missing` |
| 2 | 같은 신호 종류의 채점된 표본이 1건 이상이다 | `signal_track_record_missing` |
| 3 | 표본이 20건 이상이다 | `insufficient_sample` |
| 4 | 실패 사례가 있다 | `failure_cases_missing` |

- 막히면 `renderable: false` 와 `blockedReason` 을 돌려준다. 오류가 아니다.
- 이 조건을 건너뛰는 인자는 없다.
- 적중률과 실패 사례는 추천 스냅샷 원장(`coach_recommendation_snapshots`)을 채점한 결과다 (SRV-REQ-024).
- 저장 추천의 신호 종류는 `coach.<action>` 이다.

---

### 대상 자산

| 자산 | 동작 |
|---|---|
| 코인 | 저장 추천을 만든다 |
| 국내 주식 | 저장 추천에 넣지 않고 이유를 알려 준다. 장기 판단 표본이 20건 미만이면 `insufficient_history`, 20건 이상이면 `symbol_judgment_only` |

- 종목 판단은 이 조건으로 숨기지 않는다. 종목 판단에는 대신 주의 표시가 붙는다 (ADR-010).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~5, FR-50~53 이 파일 · FR-10~14 DB-REQ-018-02 · FR-20~24 DB-REQ-018-03 · FR-30~33, FR-40~43, FR-62 DB-REQ-018-04 · FR-60, FR-61, FR-65, FR-66 DB-REQ-018-05 · FR-63, FR-64, FR-67, FR-68 DB-REQ-018-06
- **2026-10-29**: 구현 확인 후 in-progress. 실패 사례 출처를 스냅샷 원장으로
- **2026-09-21**: 종목 판단, 가격 구간, 게이지 규칙 추가
- **2026-09-09**: 신규
