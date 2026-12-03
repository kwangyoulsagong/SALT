---
id: SRV-REQ-089
split_from: SRV-REQ-027
feature: F004
area: srv
kind: PERF
title: "코치 > 성능 관측 기록 성능 정의"
priority: critical
labels: [성능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 성능과 품질을 나중에 셀 수 있도록 남기는 기록을 정의한다.

판단 근거 세 가지가 빠진 결함, 생성 로그, LLM 호출 로그를 행으로 남기고, 프롬프트와 응답 원문은 남기지 않는다.

---

## Requirements

| 대상 | 남기는 곳 |
|---|---|
| 근거, 과거 적중률, 실패 사례 중 빠진 것 | 10분마다 쓰는 결함 줄 |
| 재생성 호출과 쿨다운 거절 | `coach_generation_logs` 상태 |
| LLM 토큰 수와 지연 | `LlmCallLog` |

- 프롬프트와 응답 원문은 기록하지 않는다.
- 성능을 고친 커밋에는 고치기 전과 후의 수치를 적는다.
- 지표를 모아 보여 주는 대시보드는 `OPS-001` 이 맡는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-60~63, FR-77 (SRV-REQ-027 에서 나눔)
