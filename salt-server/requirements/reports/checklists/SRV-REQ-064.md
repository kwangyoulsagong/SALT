# SRV-REQ-064 체크리스트 — 국내 제목 구멍

| FR | 위치 | 결과 |
|---|---|---|
| FR-1 매분 수집이 구멍을 적는다 | `market/domain/KrMoveSources.ts` `krNewsGapAfterPoll` · `KrNewsTitleGap` · 포트 넷 · `application/SyncKrMoveSources.ts` `PollKrNewsTitles`(저장 뒤 `openNewsTitleGap`) · 시험 `krMoveSources.test.ts` 경계 6 · 매분 수집 3 | [x] |
| FR-2 메우기 | `SyncKrMoveSources.ts` `FillKrNewsTitleGaps` · `infrastructure/PrismaKrMoveSourceStore.ts` 구멍 넷 · 표 `kr_news_title_gap`(마이그레이션 `20261201090000_kr_news_title_gap`) · 시험 7(to 에서 뒤로 · 닫음 · 위치 적고 잇기 · 같은 초 · 앞으로 못 가는 쪽 · 한도 초과 · 여럿 최근 먼저) | [x] |
| FR-3 구멍 먼저 · 남으면 1년 백필 건너뜀 | `workers/kr-stock.worker.ts` `kr-news-backfill` · `application/api/index.ts` `fillNewsTitleGaps` | [x] |
| FR-4 이미 난 구멍 | 손 SQL 한 줄 — `from_at` 2026-11-27 08:00 · `to_at` 2026-11-30 23:30(UTC 벽시계 = KST 11-27 17:00 ~ 12-01 08:30) | [x] 넣음 · **닫힘**(2026-12-02 확인 — `kr_news_title_gap` 0행) |

| 검증 | 결과 |
|---|---|
| `npm test` | 2,029 통과 |
| `npm run build`(tsc) · `npm run lint` · `npm run test:layer-check` | 통과 |
| 변이 2 — scratchpad 사본으로 되돌림 | 구멍 안 적음 → 3 실패 · 위치 앞으로 감 → 1 실패 |
| `npx prisma migrate deploy` | 이 마이그레이션 하나만 대기 · 적용 |
| 이미 난 구멍(2026-12-02 확인) | `kr_news_title_gap` 0행 · 하루 제목 수 11-27 2,491 · 11-28(토) 71 · 11-29(일) 149 · **11-30 3,010**(160 에서) · 12-01 2,574 — 주말 수는 이전 주말(64 ~ 67)과 같은 수준 |
| 실 서버(재기동) | 10:04:10 `국내 제목 구멍 메우기: 2쪽 · 새 3건 · 닫음 0/1` · 구멍 `to` 08:30 → 08:24:03 → 뒤로 이어 감 |

### 검증 중 찾아 고친 것

- 메우기 위치가 **앞으로** 갈 수 있었다 — 쪽이 위치보다 새 행만 주면 `position = oldest` 가 위치를 되돌린다(같은 쪽을 영원히). 처음 시험(같은 초 둘째 쪽)이 이걸 잡았다 → "위치는 뒤로만" 규칙 · 시험 한 줄

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 다음 수면에서 구멍이 저절로 적히는지(손 SQL 없이) | 수면을 일부러 만들지 않았다 — 시험이 같은 조건(쪽 상한 · 한도 초과 · 같은 초)을 본다 | 다음 수면 · 재기동 뒤 `kr_news_title_gap` |
| ~~1년 백필이 `2026-10-28 18:53:17` 에서 30쪽 · 새 0건으로 멈춰 돎(11-20 로그)~~ | ~~이 REQ 범위 밖~~ — 원천은 앞을 준다. 자정 입력이 원인 | **`SRV-REQ-065`(2026-12-02)** |
