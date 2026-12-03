---
id: DB-REQ-091
split_from: DB-REQ-018
feature: F004
area: db
kind: FUNC
title: "코치 > 판단 피드백 > 저장 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 판단에 남기는 피드백의 저장 규칙을 정의한다.

사용자가 판단을 따랐는지, 넘겼는지를 남기면 덮어쓰지 않고 매번 새 행으로 쌓는다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 저장 위치 | `investment_insights` 에 `payload.kind = coach_feedback` 인 행 |
| 반복 | 같은 추천에 다시 남기면 행이 하나 더 쌓인다 |
| `symbol` | 필수. 20자까지. 대문자로 저장 |
| `mode` | 필수. `scalp` \| `long_term` |
| `action` | 필수. `followed` \| `ignored` \| `saved` \| `dismissed` |
| `outcome` | `unknown`(기본) \| `profit` \| `loss` \| `breakeven` |
| `note` | 선택. 500자까지 |
| `insightId` | 선택 |

- 피드백은 점수 계산에 쓰지 않고 기록만 한다.
- 주문은 실행하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10~14 (DB-REQ-018 에서 나눔). 지금 코드 기준으로 덮어쓰기, 삭제 연동, `reasonCode` 4종은 본문에서 뺌
- **2026-10-29**: 구현 확인 후 in-progress. 실패 사례 출처를 스냅샷 원장으로
- **2026-09-21**: 종목 판단, 가격 구간, 게이지 규칙 추가
- **2026-09-09**: 신규
