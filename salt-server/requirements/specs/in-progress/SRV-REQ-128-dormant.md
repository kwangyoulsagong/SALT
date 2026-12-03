---
id: SRV-REQ-128
split_from: SRV-REQ-008
feature: F000
area: srv
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md, pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
title: "서버 > 꺼 둔 기능 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

화면에서 뺀 미션, 피드, 대시보드, 순위 기능의 서버 동작을 정의한다.

코드는 남기고 경로만 닫는다. 부르면 410 이 온다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 대상 | 미션, 피드, 대시보드, 인사이트 순위 |
| 경로 | 등록하지 않는다. 부르면 410 |
| 코드와 데이터 | 지우지 않는다. 새 구조로 옮기지도 않는다 |
| 되살리기 | 경로를 다시 등록하면 200 이 온다(`/api/missions` 로 확인) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-008 의 Changelog 에 대응표가 있다
