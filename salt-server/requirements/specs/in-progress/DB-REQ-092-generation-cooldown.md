---
id: DB-REQ-092
split_from: DB-REQ-018
feature: F004
area: db
kind: FUNC
title: "코치 > 추천 다시 만들기 > 대기 시간 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

추천을 다시 만드는 요청의 대기 시간 규칙을 정의한다.

사용자가 직접 요청하면 5분에 한 번만 만들고, 실패하거나 거절한 요청도 기록한다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 대기 시간 | 300초. 설정값이다 |
| 판정 | 마지막으로 받아들인 수동 요청의 시각 |
| 대상 | 수동 요청(`manual`). 서버가 주기적으로 만드는 것(`worker`)에는 적용하지 않는다 |
| 기록 | `coach_generation_logs`. 상태는 `running` \| `succeeded` \| `failed` \| `cooldown_rejected` |
| 남기는 값 | 만든 방식(`llmSource`), 걸린 시간(`durationMs`), 오류 코드. 내용은 남기지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20~24, FR-42 (DB-REQ-018 에서 나눔)
- **2026-10-29**: 구현 확인 후 in-progress. 실패 사례 출처를 스냅샷 원장으로
- **2026-09-21**: 종목 판단, 가격 구간, 게이지 규칙 추가
- **2026-09-09**: 신규
