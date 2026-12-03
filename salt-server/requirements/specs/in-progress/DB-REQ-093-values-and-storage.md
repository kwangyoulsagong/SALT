---
id: DB-REQ-093
split_from: DB-REQ-018
feature: F004
area: db
kind: FUNC
title: "코치 > 저장 추천 > 값의 범위 · 저장하지 않는 것 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

추천 데이터에 담을 수 있는 값과 저장하지 않는 값을 정의한다.

점수는 0 ~ 100 이고 확률이 아니며, AI 에 보낸 지시문과 원래 답은 저장하지 않는다.

---

## Feature Description

### 값의 범위

| 값 | 규칙 |
|---|---|
| `score` | 0 ~ 100. 응답에 `scoreNote: 점수는 확률이 아닙니다` 를 함께 보낸다 |
| `action` | `buy` \| `sell` \| `hold` \| `rebalance` |
| `kind` | `recommendation`, `coach_feedback`, `behavior`, `risk`, `symbol_judgment` |
| `confidence` | 새 값을 저장하지 않는다 |

- 값의 확인은 DB enum 이 아니라 서버가 한다.

---

### 저장하지 않는 것

| 대상 | 규칙 |
|---|---|
| AI 지시문과 원래 답 | 저장할 컬럼을 두지 않는다. 해설 문장만 저장한다 |
| 계좌 식별자, 거래소 키 | 지시문에 넣지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-30~33, FR-40, FR-41, FR-43, FR-62 (DB-REQ-018 에서 나눔)
- **2026-10-29**: 구현 확인 후 in-progress. 실패 사례 출처를 스냅샷 원장으로
- **2026-09-21**: 종목 판단, 가격 구간, 게이지 규칙 추가
- **2026-09-09**: 신규
