---
id: BFF-REQ-157
feature: F011
area: bff
kind: API
title: "화면 실시간 시세 > 10분 요약 기능 정의"
priority: high
labels: [기능 정의, 운영]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

화면에 시세를 보내는 프로세스가 10분마다 남기는 요약 줄을 정의한다.

수집 모니터가 이 줄로 화면 시세가 얼었는지 안다.

---

## Feature Description

- 문구: `📊 BFF 화면 시세 10분: 접속 2 · 구독 307 · 마지막 시세 3초 전`
- 아직 받은 시세가 없으면 `마지막 시세 -`

---

## Changelog

- **2026-12-21**: 신규 — 화면 시세가 얼어도 모니터는 프로세스가 살아 있는 것만 봤다
- 구현: `bff/src/websocket/feed-summary.ts` · `bff/src/websocket/server.ts` · `bff/src/websocket/__tests__/feed-summary.test.ts`
