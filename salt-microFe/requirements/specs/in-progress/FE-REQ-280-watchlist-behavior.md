---
id: FE-REQ-280
split_from: FE-REQ-010
feature: F000
area: fe
kind: FUNC
title: "투자 > 관심 종목 탭 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (C절 FR-20~29, D-2절 FR-40~46), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

관심 종목 탭에서 종목을 보고 빼는 동작을 정의한다.

자산군 탭에 맞는 관심 종목만 보이고, 실시간 차트의 별과 같은 상태를 쓴다.

---

## Feature Description

### 조작

| 조작 | 결과 |
|---|---|
| 자산군 탭 | `코인` 또는 `국내 주식` 종목만 보인다 |
| 마우스 올리기, 포커스 | 미리보기를 바꾼다 |
| 행 누르기 | 종목 상세로 간다 |
| `★` | 관심에서 뺀다. 실시간 차트의 별도 함께 바뀐다 |
| 빼기 실패 | `관심 종목을 바꾸지 못했습니다.` |

---

### 추적 한도

| 항목 | 동작 |
|---|---|
| 세는 대상 | 보유를 뺀 관심 종목 수. 서버 값을 그대로 쓴다 |
| 보유 종목 | 늘 추적되고 뺄 수 없다 |
| 한도 초과 | 별을 되돌리고 `하나를 빼야 추가할 수 있어요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-32 · FR-34 · FR-37 · FR-74 · FR-75
