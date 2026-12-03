---
id: SRV-REQ-127
split_from: SRV-REQ-008
feature: F000
area: srv
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md, pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
title: "계정 · 알림 > 투자 알림 종류 제한 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

투자 알림이 만들어지는 조건을 정의한다.

투자 알림은 `signal_update` 한 종류이고, 금액과 문장 없이 코드와 값만 담는다. 지금 알림은 Kotlin `notification` 이 맡는다(`SRV-REQ-048`).

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 종류 | `signal_update` 하나. 그 밖의 투자 알림은 만들 수 없다 |
| 심리, 대형 체결 알림 | 만들지 않는다. 조회 화면은 그대로 읽는다 |
| 금액 | 알림에 담지 않는다. 잠금 화면에 자산 금액이 뜨지 않게 |
| 문구 | 서버는 코드와 값만 준다. 문장은 프론트가 만든다 |
| 북마크 | 알림을 만들지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-008 의 Changelog 에 대응표가 있다
