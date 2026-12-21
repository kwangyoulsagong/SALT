---
id: SRV-REQ-273
feature: F017
area: backend
kind: FIX
title: "뉴스 > 본문 수집 > 원천 판정 기능 정의"
priority: high
labels: [기능 정의, 뉴스, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

매체 규칙(robots)을 못 받은 때와 시험판 릴리스와 한 기사에 종목이 여럿인 때의 수집을 정의한다.

일시 실패가 매체를 끄지 않고, 회사 사정 칸에 시험판이 오르지 않고, 같은 기사의 종목이 빠지지 않는다.

---

## Feature Description

### robots

| 상황 | 결과 |
|---|---|
| 하루 안 저장본 | 저장본 |
| 못 받음(연결 실패 · 5xx) · 이레 안 저장본 있음 | 저장본을 쓰고 30분 뒤 다시 물음 |
| 못 받음 · 쓸 저장본 없음 | 막음 · 30분 뒤 다시 물음 |
| 기사 주소의 robots 를 못 받음 | 그 기사는 실패 — 다음에 다시 받음 |

### 시험판

- GitHub 릴리스 이름에 버전 뒤 `alpha` · `beta` · `rc` 등이 붙거나 `Testnet ONLY` 면 넣지 않는다

### 같은 기사

- 추출할 때 같은 주소로 이어진 제목들의 종목을 합친다

### 너무 긴 주소

- 2,600바이트를 넘으면 건너뜀으로 센다

### 실행 기록

- AI 본문 회차는 받은 본문 수와 실패 수를 남긴다

---

## Changelog

- **2026-12-21**: 신규 — 수집기 조사에서 나온 뉴스 쪽 나머지 결함
- 구현: `salt-server/src/news/domain/Robots.ts` · `salt-server/src/news/domain/OfficialSources.ts` · `salt-server/src/news/application/CollectAiBodies.ts` · `salt-server/src/news/application/CrawlNews.ts` · `salt-server/src/news/infrastructure/PrismaAiBodyStore.ts` · `salt-server/src/workers/news-crawler.worker.ts` · `salt-server/src/news/application/__tests__/collectAiBodies.test.ts` · `salt-server/src/news/domain/__tests__/testRelease.test.ts`
