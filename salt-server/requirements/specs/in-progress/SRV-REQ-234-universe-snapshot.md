---
id: SRV-REQ-234
split_from: SRV-REQ-057
feature: F017
area: server
kind: FUNC
title: "시장 > 추적 목록 일별 기록 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-11-10
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md (v2 FR-8)
---

## Summary

그날의 추적 종목 목록을 남기는 동작을 정의한다.

나중에 과거 검산에서 사라진 종목이 빠지는 왜곡을 막는다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 때 | 매일 |
| 대상 | 코인 활성 마켓과 국내 유니버스 |
| 저장 | 하루 종목당 한 행(`DB-REQ-044`) |
| 같은 날 다시 | 새 행 0 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-7 이 파일
