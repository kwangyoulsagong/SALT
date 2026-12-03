---
id: FE-REQ-053
area: frontend
kind: ARCH
title: "투자 > zone 분리 구조 정의 — coach · market · portfolio → packages/domain-invest + apps/web-investment"
priority: high
labels: [구조 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-005-domain-zones.md
---

## Summary

투자 화면 전부(entities/coach 8,559줄 · market 4,759줄 + portfolio · 관련 features · widgets · pages)를 셸(`apps/web`)에서 `packages/domain-invest` 와 `apps/web-investment` 로 옮기는 구조를 정의한다. 동작 변경은 0이다 — 투자는 동결이다.

가장 큰 이동이라 먼저 해서 zone 규칙을 증명한다. 이동(기계적)과 조립을 커밋 둘로 나눈다.

## Requirements

### 커밋 1 — 기계적 이동 (FR-1)

- 투자 슬라이스를 `packages/domain-invest/src/{entities,features,widgets,pages}` 로 `git mv` 한다.
- import 경로만 바꾼다. 동작 · 스타일 변경 0.

### 커밋 2 — 조립 (FR-2)

- `apps/web-investment/app/{investments,investments/[symbol],coach/report,coach/signals/[type],search}` 라우트가 패키지 pages 를 렌더한다.
- 셸에서 해당 라우트를 삭제한다.
- 셸 라우트를 지우는 커밋에서 `registry.json` `invest.hostedIn` 을 `"web"` → `"web-investment"` 로 바꾼다 — 그래야 셸 링크가 cross-zone 으로 잡히고 rewrites `fallback` 이 zone 으로 보낸다.
- FR-1 에서 `packages/domain-invest` 를 만들 때 `.eslintrc`(`@repo/fsd/layers`)를 같이 넣고 `cross-domain` 변이를 ESLint 로 확인한다.
- `ops/salt.sh` 이름 표에 `web-investment`(3002)를 둔다.

### 셸 홈 분리 (FR-3)

- 셸 홈의 `home-briefing` 이 coach · portfolio 를 직접 읽는 것을 끊는다.
- `FE-REQ-055`(홈 카드)와 같은 PR 로 낸다(BFF 홈 계약 변경 `BFF-REQ-046`).

### 투자 zone 안 탭 (FR-4)

- 투자 zone 안 탭(시장 · 코치 · 내 자산) — F006 FR-1~6 "3탭"을 zone 안 탭으로 다시 읽는다.
- FEATURE-006 문서 갱신은 PM 몫이다.

### 실시간 연결 (FR-5)

- 실시간 시세 WebSocket · SSE 해설 연결은 zone 안에서 그대로 둔다(연결 주인 = 투자 zone).

### 이동 실측 (FR-6)

- 셸 ↔ 투자 이동을 실측한다 — 전환 시간 · 가격 깜빡임(Chromium · Safari).
- 결과는 `FE-REQ-054` 착수 기준이 된다.

### 기존 REQ 경로 (FR-7)

- 기존 투자 REQ(F004 · F006 · F008 · F009 · F011 · FE-REQ-046 · 049 · 050)의 파일 경로가 바뀐다.
- 각 REQ Changelog 에 "경로 이동 FE-REQ-053" 한 줄을 남긴다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현(2026-11-02 done, 슬라이스 `requirements/specs/done/MONEY-F1-invest-zone-home-cards-slice.md`):
    - FR-1: 슬라이스 25개(entities 3 · features 11 · widgets 7 · pages 4) → `packages/domain-invest/src` — 369 파일 전부 R100(내용 무변경). 패키지 안 레이어 alias 는 그대로, zone 앱 `tsconfig` paths 가 패키지로 푼다. **먼저** shared 레이어를 `packages/web-shared` 로(`20971abf`, 사용자 결정 — core · ui 로 쪼개지 않는다)와 zone 공용 레이아웃(`@repo/web-shared/layout`: 프로바이더 · 프레임 · 프로필 메뉴 · 404 · 글꼴)을 올렸다 — 패키지는 셸 `src` 를 import 못 한다
    - FR-2: `apps/web-investment/app` 라우트 6 + `not-found` + `/investments/sitemap.xml`. 셸 라우트 삭제와 `invest.hostedIn` → `web-investment` 를 한 커밋(`b00b0cea` — 되돌리기 지점)
    - FR-3: 홈 투자 블록 → BFF 카드(`417076d8` · `FE-REQ-055`) — 셸의 투자 import 0
    - FR-4: 투자 zone 안 이동은 같은 앱(soft) — "3탭" 재해석은 FEATURE-006 이력에 적음
    - FR-5: 실시간 시세 WS(투자 표 실시간 기준 시각 갱신) · 해설 SSE(투자 zone 페이지에서 `explain/stream` 200 `text/event-stream` · `message.start` → `step`, main 과 같음)
    - FR-6: 셸 홈 카드 → `/investments` 누름부터 새 문서까지(dev 서버 · 셸 프록시 경유 · 5회 중앙): Chromium 455ms · WebKit 447ms, 되돌아오기(카드까지) 476 · 562ms. 로드 시점 숫자 5/5. `FE-REQ-054` 착수 기준
    - FR-7: 경로가 바뀐 · 파일이 걸친 기존 REQ 40곳 Changelog · 체크리스트 · 회고에 한 줄씩
    - 판단: 홈 보유 목록 → 코치 리포트 맨 위 "내 보유"(사용자 결정, `c5ec66ed`) · `/settings` 내용(전부 투자)을 `/coach/settings` 로, 셸 `/settings` 는 링크 목록(사용자 결정 2026-11-02) · zone 을 넘는 셸 이동 2곳(404 링크 `ZoneLink` · 온보딩 `useZoneNavigate`)
  - 확인(done 당시): 커밋 1 diff 가 rename + import 경로뿐 — 슬라이스 이동 커밋(`b00b0cea`) 369 파일 R100, import 경로 치환은 앞 커밋(`20971abf`) · 투자 화면 이동 전후 동일 — 스크린샷 대신 DOM 구조 대조(숫자 지움, main 3100 vs 3000): 상세 · 리포트 · 검색 · 404 0 차이, `/investments` 는 의도한 시세 타일 수정(`a55d8ca4`)뿐 · 셸 코드에 `domain-invest` import 0(lint · 훅 `shell-domain`) · 가격 깜빡임 0 — 화면 코드 무변경(R100) · 로드 시점 숫자 5/5
  - 계약: BFF 홈 계약 `BFF-REQ-046`(같은 PR)
- **2026-11-20**: 걸침 — `FE-REQ-076` 1단계(데스크톱 카드 판): 셸 `/settings` 를 카드 판으로 — 패널 내용 그대로
- **2026-11-20**: `FE-REQ-072` 가 걸침(`feat/fe-req-072-mobile-screens`) — 셸 `@/app` 이 다시 열던 `EMBED_SCRIPT` 를 뺐다. 투자 화면 위치 무변경. 루트 `requirements/specs/done/F019-s2-mobile-screens-slice.md`
- **2026-11-20**: 로컬 셸 포트 3000 → 3100(사용자 "3000번 회사거 해야해서", 주인 `OPS-002`) — 이 REQ 파일에 박힌 3000 만 3100 으로(레지스트리 셸 `devPort` · BFF `WEB_ORIGINS` 기본값 `localhost:3100,127.0.0.1:3100` · 측정 안내 주소 · zone 이름 표 주석). 동작 변경은 포트뿐
- **2026-11-20**: `FE-REQ-060` 3단계 금융 팁(`feat/fe-req-060-s3-tips`, 루트 `requirements/specs/in-progress/MONEY-desktop-tips-slice.md`) — 설정 화면 `PageFrame` · `NavChevron` · `ZoneLink` import 를 `@repo/web-shared/ui/frame` 으로(동작 변경 0)
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — 셸 `src/app` 재수출에서 `FONT_VARIABLES` 를 뺐다 — `fonts.ts` 삭제(시스템 서체)
- **2026-11-13**: 서버 S3d 짝(루트 `requirements/specs/done/MONEY-S3d-identity-classify-usage-slice.md`) — `ops/salt.sh` 웹 zone 줄에 `web-tips` 3005(이 REQ 줄은 그대로 — 같은 줄에 이름이 나란히 있다)
- **2026-11-12**: 서버 S3c 내 데이터(짝 — 루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`): 셸 `/settings` 페이지에 패널 둘을 붙임(투자 링크 아래 — 지우기가 맨 끝). 이 REQ 몫 기능 변경 0
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/domain-invest/src/pages/coach/ui/CoachSettingsBody.tsx` — 사람 · AI 칸 유리막(`SignInRequired`)
- **2026-11-10**: 커밋 대조 — 위 `FE-REQ-069` 줄의 커밋 `29b9a212`
- **2026-11-10**: 보유 요약 자리 홈 → 리포트(이 REQ) → `/portfolio`(`FE-REQ-069`) · `coach-console` 문구 주석
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): 변경 없음(이 REQ 몫) — BFF `home-card.viewmodel` 에 `INVEST_HREF` 상수(투자 카드 · 첫 입력이 같은 경로를 쓰게) `066ba971`
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): 파일만 걸침 — 셸 `/settings`(머리 주석 주인)에 알림 패널
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: 공용 레이아웃에 `PublicShell`(공개 zone 껍데기 — 로고 머리 + main, 앱 내비 · 안내 · prerender 없음) export 추가
- **2026-11-05**: FE-REQ-013 FR-80 2단계 확인 단계: 이 REQ 가 주인인 화면 파일의 낡은 이유 주석("토큰이 `localStorage` 라 클라이언트")에 정정 문장(`95829941`, 주석만 · 동작 0). 서버 조회 이관은 `FE-REQ-013` FR-81(국내 주식은 약관상 대상 아님). 루트 `requirements/specs/done/F000-cookie-session-slice.md`
- **2026-11-03**: MONEY-S1b — `cdeb5f7c` web-shared 패키지(이 REQ 가 만든)의 lib 에 `readAmountInput` · `useAmountInputGuard` · `labelOr` 추가. 기존 export 무변경
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 커밋 대조 — `ops/salt.sh` 머리 주석(이 REQ 의 zone 별 dev 서버 줄 아래 운영 빌드 주의 두 줄, `9ef6dc92`). 주인은 `OPS-002`, 동작 무변경
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — zone 공용 레이아웃(`@repo/web-shared/layout`)이 앱 내비게이션 · prerender 규칙 · 문서 간 전환 · 이동 계측을 갖는다(`e0bce695`). 프로필 메뉴는 화면별이 아니라 머리 한 자리(`<header>` → `<div>`, 메뉴 정렬 끝). 투자 zone `next.config.js` 는 프리셋(`7b8b1110`). 이 REQ 머리 블록의 "`FE-REQ-054` 전까지 그 레이아웃이 임시로 맡는다"가 닫혔다
- **2026-11-02**: **done** — 위 "구현" 표. 슬라이스 `requirements/specs/done/MONEY-F1-invest-zone-home-cards-slice.md`. 같이 고친 기존 결함 7(실화면 확인 중 발견): `/search` 수화 불일치(조회 훅 14곳) · 코치 프로필 첫 저장 경합 500 · 관심 종목 시세 갱신이 연결 풀 점유 · 웹 글꼴 404 · 시세 타일 변동률 잘림 · 로그인 상태에서 `/` 로그인 화면 깜빡임 · 서버 시간 초과 500 → 504(`0440a654`) — 각 주인 REQ 에 기록
- **2026-11-02**: `FE-REQ-052` done — `apps/web-investment` 빈 골격 · 레지스트리 `invest` 가 생겼다. **FR-2 에 더한다**: 셸 라우트를 지우는 커밋에서 `registry.json` `invest.hostedIn` 을 `"web"` → `"web-investment"` 로(그래야 셸 링크가 cross-zone 으로 잡히고 rewrites `fallback` 이 zone 으로 보낸다). FR-1 에서 `packages/domain-invest` 를 만들 때 `.eslintrc`(`@repo/fsd/layers`)를 같이 넣고 `cross-domain` 변이를 ESLint 로 확인. `ops/salt.sh` 이름 표에 `web-investment`(3002)
- **2026-10-30**: 신규(to-do)
