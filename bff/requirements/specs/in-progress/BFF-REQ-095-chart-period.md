---
id: BFF-REQ-095
split_from: BFF-REQ-007
feature: F000
area: bff
kind: FUNC
title: "투자 > 차트 > 기간 값 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

차트 기간 값을 확인하는 동작을 정의한다.

예: `period=miniute`로 부르면 422를 받는다.

---

## Feature Description

### 기간

| 값 | 결과 |
|---|---|
| `minute` · `day` · `week` | 통과 |
| 값 없음 | 통과. 기본값은 서버가 정한다 |
| 그 밖 | 422 `MARKET_CHART_PERIOD_UNSUPPORTED`, `Unsupported chart period: {값}` |

- 틀린 철자를 BFF가 고쳐 주지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-50~52 이 파일
- **2026-10-30**: `week` 추가
- **2026-10-28**: 오류 코드 추가(`3f38160`)
