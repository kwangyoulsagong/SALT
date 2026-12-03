---
id: SRV-REQ-070
feature: F017
area: backend
kind: FIX
title: "뉴스 > KIS '인포스탁' 모음 원천 스키마 정의 — 인포스탁데일리 RSS 에 있는 기사만 그 매체로 세고, 자동 속보는 켜진 매체 덮임률 분모에서 뺀다"
priority: high
labels: [스키마 정의, 뉴스]
created: 2026-12-02
revised: 2026-12-03
status: in-progress
source: "수집 점검 — 본문 덮임(켜진 매체) 18% → 사용자 \"베스트케이스로 · 고쳐야지\" (2026-12-02)"
---

## Summary

KIS 국내 시황 제공처 '인포스탁'을 매체가 아니라 **모음 원천**으로 두는 규칙을 정의한다. AI 본문 덮임(켜진 매체, `SRV-REQ-058` FR-6)이 지난 24시간 18%(147/814)로 보였다. 워커는 정상이었다 — **분모가 틀렸다.** 814건 중 650건(80%)이 `kr / infostock / unmatched` 였다.

KIS '인포스탁'(코드 7)이 `Outlets.ts` 별칭 `["인포스탁", "인포스탁데일리"]` 로 매체 인포스탁데일리에 묶여, 그 RSS 에 영영 나오지 않는 자동 항목(순위표 · VI 발동 · 대량보유 · 임원 지분 공시 요약 · 모닝 브리핑 · 다른 매체 기사)이 켜진 매체 제목으로 셌다. 11-23 뒤 하루 unmatched 470~905 · ok 3~16. `SRV-REQ-058` 2026-11-14 정정("83건 중 1건 이어짐")과 회고("같은 이름 ≠ 같은 원천")가 이미 짚은 사실을 이름표가 그대로 둔 것이다.

## Data Definition

### 서비스 · 단계 · 테이블 · BFF (msa §1)

| 질문 | 답 |
|---|---|
| ① 서비스 | `market` 서비스(Express `news` 컨텍스트) |
| ② 단계 | Express |
| ③ 테이블 | `news_ai_body` · `news_outlet` · `news_rss_item` — 이 서버 표, 스키마 변경 0 |
| ④ BFF | 무변경 |

### 근거(2026-12-02 실DB 읽기)

| 본 것 | 값 |
|---|---|
| 제공처 · 분류 코드 | 14일 infostock 행 전부 코드 7 · 분류 01/02 가 ok 와 unmatched 양쪽에 있다 — 코드로는 못 가른다 |
| 하루 양 | 인포스탁데일리 RSS 는 하루 약 20건, KIS '인포스탁' 은 하루 500~900건 |
| 이어진 기사 | 14일 동안 이어진 92건은 전부 RSS 와 같은 제목(Dice ≥ 0.8)이었다 — **진짜 인포스탁데일리 기사도 KIS '인포스탁' 으로 온다**(`[1202시황레이더]` · `[테마시황]` · 목표가 기사 등). 별칭을 지우기만 하면 이 덮임을 잃는다 |
| RSS 지연 | 이어진 기사의 RSS 받은 시각 − 제목 시각: 10% 1분 · 중앙 5분 · 90% 40분. 처음 회차에 못 찾았다고 끝내면 안 된다 |

### 결정

- KIS '인포스탁'을 매체가 아니라 **모음 원천**(`AGGREGATE_SOURCES`)으로 둔다.
- 이름표가 아니라 **잇기 판정**이 귀속을 정한다. 후보 매체(인포스탁데일리) RSS 에서 같은 기사가 나오면 그 매체 행(`pending` → `ok`), 못 찾으면 매체 없이 `unmatched`(`outlet_id` 비움 · 잇기 창 24시간 안 재시도는 그대로).
- 제목 꼴(정규식) 목록은 쓰지 않는다 — 자동 항목 꼴은 늘고 바뀌지만 RSS 존재는 사실이다.

### 원천 이름 (FR-1)

| 항목 | 내용 |
|---|---|
| 모음 | `Outlets.ts` `AGGREGATE_SOURCES`(`kis_infostock` — 이름 '인포스탁' · 후보 `infostock`) |
| 판정 | `titleSourceResolver`(매체 → 모음 → 모름) |
| 매체 `infostock` 별칭 | '인포스탁데일리' 만 |
| 겹침 | 모음 이름이 매체 이름과 겹치면 시험이 깬다 |

### 모음 제목 잇기 `linkAggregateTitle` (FR-2)

| 경우 | 결과 |
|---|---|
| 켜진 후보 매체 RSS 에서 같은 기사 | 그 매체 `pending` |
| 못 찾음 | `unmatched` + `outlet_id` 비움 |
| 켜진 후보 0 | `no_outlet` |
| 같은 기사 판정 | `pickSameArticle` 그대로 |

### 저장 (FR-3)

- `PrismaAiBodyStore.saveLinks` 다시 쓰기 조건에 `outlet_id` 를 넣는다 — 바뀐 귀속도 바뀐 것이다.
- 값이 같은 행은 여전히 안 쓴다(맹목 재쓰기 0).

### 덮임 셈 (FR-4)

| 곳 | 내용 |
|---|---|
| `ops/panel-cells.sql` | 본문 덮임 줄에 `모음 N%`(매체 없는 unmatched 몫) |
| `ops/ai-body-coverage.sql` | 판정 `모음 — 매체 RSS 에 없음`(목록에 더할 후보로 읽히지 않게) |
| 허용 분모 | 원래대로 `news_outlet.enabled` — 귀속이 고쳐지면 저절로 맞는다 |
| 문턱 | `:body_target_pct` 그대로(`collectors.json` N6) |

### 공시 경로 덮임 (FR-5) — 범위 밖

- 공시(DART) 경로 덮임을 공시에서 나온 KIS 제목에 세는 일은 하지 않는다.
- `kr_news_title` 에 공시 접수번호가 없고 `dart:<접수번호>` 키와 잇는 길은 회사 · 보고서 이름 · 시각 퍼지 조인뿐이다. 깨끗한 키가 없다.

### 이미 있는 행

- 잇기 창(24시간) 안 `infostock / unmatched` 행은 **다음 워커 회차에** `needsLink` 가 다시 판정하고, FR-3 덕에 `outlet_id` 가 비워진 채 다시 써진다(수동 DB 쓰기 0).
- 창 밖 옛 행은 `outlet_id = infostock` 그대로 남는다. 덮임 창이 1~25시간 전이라 뉴스 워커 재기동 뒤 약 1시간이면 셈에서 빠진다. 지난 기록(14일 6,354행)은 고치지 않는다.

### 계약 영향

- BFF · 프론트 무변경. DB 스키마 무변경.
- `news_ai_body` 에 `status = unmatched` · `outlet_id IS NULL` 조합이 새로 생긴다.
- 읽는 곳은 ops SQL 셋(`ai-body-coverage` · `panel-cells` · `collect-monitor/sql/n6`)뿐이고 n6 은 `enabled` 매체만 세어 그대로 맞다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 확인: 신규(`fix/srv-req-070-infostock-source`) · FR-1~4 구현(done) · FR-5 범위 밖 판정 · 고친 뒤 예상 실측
  - 확인(수용 기준): 원천 판정 경계 표(인포스탁 → 모음 · 인포스탁데일리 → 매체 · 다른 매체 · 모름 · 이름 없음) + 모음 잇기 경계 표(RSS 에 있는 기사 → 매체 행 · 자동 항목 넷 → 매체 없이 · 다른 매체 RSS · 켜진 후보 0 · 창 안 재시도) — `aiBody.test.ts` [x]
  - 확인(수용 기준): 유스케이스 한 회차 · 다음 회차(늦게 실린 기사가 이어짐) — `collectAiBodies.test.ts` [x]
  - 확인(수용 기준): 변이 — 별칭 '인포스탁' 을 되돌리면 시험 3 실패(scratchpad 사본으로 되돌림) [x]
  - 확인(수용 기준): `zsh ops/panel-cells.test.sh` 전부 통과 — 주입 `본문 덮임 모음 원천 분모 밖` → `ok 50% · 허용 100% · 막힘 0% · 모음 50%` [x]
  - 확인(수용 기준): 서버 `npm test` 2065 · `lint` · `build` · `test:layer-check` [x]
  - 확인(수용 기준): 고친 뒤 예상(실DB 읽기 · 옛 infostock unmatched 를 모음으로 친 셈): 켜진 매체 149/166(90%) — 국내 126/135(93%) · 코인 23/31(74%) [x]
  - 확인(수용 기준): 뉴스 워커 재기동 뒤 실측 — 덮임 줄 `허용` 90% 안팎 · `모음` 몫이 국내 70% 안팎 [ ]
- **2026-12-02**: 신규(`fix/srv-req-070-infostock-source`) · FR-1~4 구현 · FR-5 범위 밖 판정 · 고친 뒤 예상 실측
