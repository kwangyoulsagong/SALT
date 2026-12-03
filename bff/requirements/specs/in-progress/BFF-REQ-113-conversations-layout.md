---
id: BFF-REQ-113
split_from: BFF-REQ-027
feature: F006
area: bff
kind: FUNC
title: "투자 > 코치 대화 > 목록 · 패널 배치 기능 정의"
priority: critical
labels: [기능 정의, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

지난 대화 목록과 메시지, 코치 패널 배치 저장의 동작을 정의한다.

---

## Feature Description

### 목록

| 항목 | 동작 |
|---|---|
| 쪽 넘기기 | 커서. `limit` 1~50 |
| 커서가 UUID가 아님 | 400 `INVALID_CURSOR` |
| 메시지 | `sentences`, `status`(`streaming` · `complete` · `failed`), `source`, `links`, `gaps`, `card` |
| 링크 종류 | `risk_budget` · `profit_plan` · `behavior_mirror` · `size_check` · `symbol` · `plan`. 모르는 것은 거른다 |
| 깨진 행 | 버린다 |
| 삭제 | 요청할 때만. 204 |

---

### 패널 배치

| 항목 | 동작 |
|---|---|
| 형식 | 내용은 검사하지 않는다. 객체가 아니면 400 `PANEL_LAYOUT_INVALID` |
| 크기 | 16KB 초과 413 `PANEL_LAYOUT_TOO_LARGE` |
| 읽기 실패(5xx, 시간 초과) | 200 `{ tree: null, degraded: true }` |
| 401 · 403 | 그대로 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-40~43 · FR-50~52 · FR-113 이 파일
- **2026-11-19**: 틀린 커서 400, 패널 배치
- **2026-11-18**: 대화 목록 중계
