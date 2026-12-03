---
id: SRV-REQ-101
split_from: SRV-REQ-039
feature: F009
area: server
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md FR-33 · requirements/reports/research/2026-09-24-fund-manager-coach.md E3
title: "코치 > 성적 금지어 검사 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-10-07
revised: 2026-12-03
---

## Summary

성적을 부풀리는 표현을 거르는 검사를 정의한다.

규칙 문장과 생성 문장에 아래 표현이 있으면 통과하지 못한다.

---

## Feature Description

### 거르는 표현

| 항목 | 동작 |
|---|---|
| 한국어 | `AI 가 예측`, `맞혔`, `적중` 류의 자랑, 합산 수익률, 미실현 수익률 |
| 영어 | `AI-predicted`, `unrealized gains`, `combined returns` |
| 부정 문장 | 뒤 10자 안에 `아니`, `아닙`, `아님`, `않` 이 있으면 통과 |
| 전수 검사 | 규칙 문장 전체를 같은 금지어로 검사하는 테스트가 있다 |

- 예: `AI 가 예측한 것이 아닙니다` 는 통과한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-039 의 Changelog 에 대응표가 있다
