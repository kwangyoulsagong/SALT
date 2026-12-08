---
id: SRV-REQ-254
feature: F016
area: server
kind: FIX
title: "시장 > 국내 시황 · 공시 제목 > 1년 백필 위치 기능 정의"
priority: high
labels: [기능 정의, 국내 주식]
created: 2026-12-07
source: salt-server/requirements/specs/in-progress/SRV-REQ-065-kr-news-title-backfill-paging.md
---

## Summary

국내 시황 · 공시 제목 1년 백필이 회차마다 어디서 이어 받는지 정의한다.

백필은 회차가 끝난 자리를 `collector_cursor` 에 적고, 다음 회차는 저장된 가장 이른 제목과 그 자리 중 이른 쪽에서 쪽을 넘긴다. 관련 종목이 있는 제목이 하나도 없는 구간(새벽 시황)을 지나도 다음 회차가 그 뒤에서 잇는다. 2026-12-07 10:11 ~ 15:59 장중 회차 272번이 같은 두 쪽(08-06 05:00 → 03:47 KST)만 다시 받았다.

---

## Feature Description

### 시작 위치

| 상태 | 시작 |
|---|---|
| 적힌 자리 없음 | 저장된 가장 이른 제목의 게시 시각 |
| 적힌 자리가 가장 이른 제목보다 이름 | 적힌 자리 |
| 적힌 자리가 가장 이른 제목보다 늦음 | 가장 이른 제목 |
| 제목 표가 빔 | 받지 않는다(매분 수집이 먼저) |
| 시작이 1년 앞(오늘 − 365일) 이전 | 받지 않는다 — 끝 |

### 위치 적기

| 항목 | 동작 |
|---|---|
| 적는 때 | 회차 끝 — 쪽을 다 돌았을 때 · 원천 끝 · 한도 초과 · 실패로 끊겼을 때 모두 거기까지 |
| 적는 값 | 마지막으로 넘긴 쪽의 위치(그 쪽에서 가장 이른 게시 시각, 같은 초면 1초 앞 — `SRV-REQ-065`) |
| 제자리 | 시작과 같으면 적지 않는다 |
| 방향 | 뒤로만 — 이미 더 이른 자리가 적혀 있으면 그대로(한 문장, 겹친 회차도 앞으로 못 민다) |

### 표 — `collector_cursor`

| 열 | 타입 | 뜻 |
|---|---|---|
| `job` | text, 기본 키 | 실행 원장 작업 이름 — `kr-news-backfill` |
| `position` | timestamptz(3) | 이어 갈 자리 |
| `updated_at` | timestamptz(3) | 적은 때 |

- 사람 행이 아니다(`user_id` 없음). 행 하나.
- 실행 원장 `cursor_before` 는 이 회차의 시작, `cursor_after` 는 적은 자리다 — 수집 모니터 B1 이 그대로 읽는다.
- 장중 2쪽 · 장 밖 30쪽 · 구멍 먼저 · 저장 규칙(관련 종목 있는 제목만)은 그대로(`SRV-REQ-064` · `065`).

---

## Changelog

- **2026-12-07**: 새로 씀 · 구현 · done. `ops/salt.sh status` B1 "위치 후퇴" 를 쫓다가 원장에서 같은 자리 되풀이를 찾았다(후퇴 판정 자체는 모니터 쪽 오판 — `OPS-006`). 검증 `salt-server/requirements/reports/checklists/SRV-REQ-254.md`
- 구현: 서버 `salt-server/src/market/application/SyncKrMoveSources.ts`(`BackfillKrNewsTitles`) · `salt-server/src/market/domain/KrMoveSources.ts` · `salt-server/src/market/infrastructure/PrismaKrMoveSourceStore.ts` · `salt-server/prisma/schema.prisma` · 마이그레이션 `salt-server/prisma/migrations/20261207170000_collector_cursor`, 테스트 `salt-server/src/market/application/__tests__/krMoveSources.test.ts`
  - 관련 문서: 루트 `requirements/specs/in-progress/F016-kr-news-title-gap-slice.md` · `salt-server/requirements/specs/in-progress/SRV-REQ-065-kr-news-title-backfill-paging.md`
- **2026-12-08**: 머지 뒤 장중 확인 닫음 — 떠 있는 서버의 2쪽 회차가 위치를 이어 감(체크리스트 마지막 행)
