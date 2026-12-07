---
id: SRV-REQ-252
feature: F017
area: server
kind: FIX
title: "시장 > 잠에서 깸 감지 > 따라잡는 동안의 수면 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-12-07
source: salt-server/requirements/specs/in-progress/SRV-REQ-233-wake.md
---

## Summary

깸 따라잡기가 도는 동안 컴퓨터가 또 잠들었다 깨는 경우와, 놓친 회차를 판정하는 기준 시각을 정의한다.

따라잡기는 구독 21개를 차례로 돌아 몇십 분 걸리기도 한다(12-04 16:09 ~ 17:13). 지금은 그동안 들어온 깸을 버리고, 놓친 회차 구독은 깬 시각과 비교한다. 그래서 따라잡는 동안 지난 하루 몇 번 작업의 회차가 사라졌다 — 패널 칸 실측(`panel-cell-check`) 12-03 12:30 · 12-04 16:30. 깸은 모아 두었다가 끝난 뒤 한 번 더 돌고, 놓친 회차는 구독이 불린 지금과 비교한다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 따라잡는 동안 온 깸 | 버리지 않는다. 여러 번이면 하나로 — 처음 잠든 때 ~ 마지막 깬 때, 잔 시간은 합 |
| 모은 깸 | 앞 따라잡기가 끝나자마자 구독 전부를 한 번 더 |
| 놓친 회차 판정 | 다음 회차 예정 시각 ≤ 지금(구독이 불린 때). 깬 시각과 지금 중 늦은 쪽 |
| 같은 깨어남에 두 길 | node-cron 놓친 이벤트와 깸 길이 같이 와도 한 번(그대로) |
| 이미 도는 중 | 같은 락이라 건너뛴다(그대로) |

- 놓친 회차를 따라 도는 작업(`catchUp`)은 멱등이어야 한다는 전제는 그대로다 — 한 번 더 도는 것은 안전하고, 빠지는 것은 하루가 비는 결함이다.

---

## Changelog

- **2026-12-07**: 새로 씀 · 구현 · done. 수집 모니터 D2(패널 칸 실측 회차 빠짐)를 쫓다가 서버 로그에서 찾았다. 검증 `salt-server/requirements/reports/checklists/SRV-REQ-252.md`
- 구현: 서버 `salt-server/src/shared/infrastructure/wake.ts`(`createWakeQueue` · `mergeWake`) · `salt-server/src/shared/infrastructure/scheduler.ts`(`attachCatchUp`), 테스트 `salt-server/src/shared/infrastructure/__tests__/wake.test.ts` · `salt-server/src/shared/infrastructure/__tests__/scheduler.test.ts`
  - 관련 문서: 루트 `requirements/specs/done/F011-slice6b-kr-orderbook-priority-slice.md` · `salt-server/requirements/specs/in-progress/SRV-REQ-233-wake.md`
