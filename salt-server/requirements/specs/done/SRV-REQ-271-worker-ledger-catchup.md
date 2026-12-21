---
id: SRV-REQ-271
feature: F017
area: backend
kind: FIX
title: "서버 > 워커 > 원장 밖 회차 · 겹친 회차 기능 정의"
priority: high
labels: [기능 정의, 운영, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

인사이트 워커와 뉴스 수집이 놓치거나 겹치지 않고 도는 동작을 정의한다.

인사이트 워커도 실행 원장에 남고 깨면 놓친 회차를 한 번 돈다. 뉴스 수집은 하나만 돌고, 검색이 모두 빈손이면 실패로 적는다.

---

## Feature Description

### 인사이트 워커(판단 · 판단 원장 · 코치)

| 항목 | 동작 |
|---|---|
| 주기 | 10분 · 부팅 때 한 번 |
| 잠든 사이 회차 | 깨면 한 번 |
| 건너뛴 단계 | 원장 메모에 이름 |

### 놓친 회차

- 놓친 회차를 돌았으면 다음 깸이 같은 회차를 또 돌리지 않는다

### 뉴스 수집

| 상태 | 결과 |
|---|---|
| 타이머와 깸이 같이 부름 | 하나만 |
| 한글 기사 0건 | 실패 — `한글 기사 0건 — 검색이 전부 실패` |

---

## Changelog

- **2026-12-21**: 신규 — 12-19 덮개 닫힌 하루 내내 판단 원장이 비었고 원장 밖이라 보이지 않음 · 뉴스 수집 하루 18 ~ 51번 겹침
- 구현: `salt-server/src/workers/investment-insight.worker.ts` · `salt-server/src/workers/news-crawler.worker.ts` · `salt-server/src/shared/infrastructure/scheduler.ts` · `salt-server/src/shared/infrastructure/__tests__/scheduler.test.ts`
