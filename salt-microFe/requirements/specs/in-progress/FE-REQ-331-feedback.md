---
id: FE-REQ-331
split_from: FE-REQ-027
feature: F004
area: fe
kind: FUNC
title: 투자 > AI 코치 > 추천 피드백 기능 정의
priority: critical
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

추천에 도움 여부를 남기는 동작을 정의한다.

`도움 됐음` 은 바로 보내고 `도움 안 됨` 은 사유를 고른 뒤 보낸다.

---

## Feature Description

### 남기기

| 항목 | 동작 |
|---|---|
| `도움 됐음` | 바로 보낸다 |
| `도움 안 됨` | 사유 4가지 중 하나를 고른다. 사유 없이 보내지 않는다 |
| 표시 | 먼저 바꾸고, 실패하면 되돌리고 알린다 |
| 자동 재시도 | 없다 |
| 이미 남김 | 그 상태를 보이고 바꿀 수 있다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
