---
id: SRV-REQ-233
split_from: SRV-REQ-057
feature: F017
area: server
kind: FUNC
title: "시장 > 잠에서 깸 감지 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-11-10
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md (v2 FR-8)
---

## Summary

컴퓨터가 잠들었다 깬 것을 알아채고 따라잡기를 시작하는 동작을 정의한다.

30초 박동의 시각이 90초 넘게 튀면 깬 것으로 본다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 감지 | 30초 박동. 벽시계가 90초 넘게 튐 |
| 따라잡는 것 | 코인 5분봉, 국내 일봉(15:45 지남), 국내 분봉, 지표 한 번 |
| 로그 | `수면 HH:MM~HH:MM(n시간) — 따라잡기 시작` 과 끝의 종목, 호출, 봉 수 |
| 놓친 회차 | 잠든 사이 지난 회차는 한 번 돈다. 따라잡는 동안 또 잔 수면도 같다(`SRV-REQ-252`) |
| 뉴스 프로세스 | 같은 감지를 쓴다 |

---

## Changelog

- **2026-12-07**: 따라잡는 동안의 수면은 `SRV-REQ-252`
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 이 파일
