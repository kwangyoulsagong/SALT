---
id: FE-REQ-065
feature: F016
area: frontend
kind: UI
title: "투자 > 뉴스 행 · 뉴스 상세 모달 UI 정의 — 국내 시황/공시 · 코인 기사"
priority: medium
labels: [UI 정의, 투자]
created: 2026-11-09
revised: 2026-12-03
source: salt-microFe/requirements/reports/research/2026-11-09-news-ui-measure.md
---

## Summary

뉴스 행 한 벌(데스크톱 글자 위계)과 뉴스 상세 모달(국내 시황/공시 · 코인 기사)의 UI를 정의한다. 투자 동결 위 사용자 요청(`F016` 화면 — 오늘 소식 · 프리뷰)이다.

코인 프리뷰 · 국내 프리뷰 · 국내 상세 "오늘 소식"이 같은 행을 쓰고, 행을 누르면 같은 모달이 열린다. 실측(리서치 문서 §1~3) 결과 참고 화면과 안 맞던 원인은 우리 뉴스 블록이 데스크톱 글자 위계(`screen-desktop.md` §2)가 아니라 모바일 토큰 · 옛 `Heading` 크기를 쓰는 것이었다.

---

## Layout Explanation

### 뉴스 행 (FR-1)

#### Layout

| Property | Value |
|---|---|
| 구성 | 제목 → 요약(있을 때만) → 메타 줄 · 오른쪽 썸네일(있을 때만) |
| Padding | 8 × 12 |
| Border Radius | 10 |
| Hover Background | `rgba(7,25,76,.04)` |
| 구분선 | 없음 |
| 누르면 | 행 전체가 버튼 — 모달을 연다 |

#### 텍스트

| Property | Value |
|---|---|
| 제목 | 14/600/20 · 한 줄 |
| 요약 | 13/500/20 · 두 줄(있을 때만) |
| 메타 | `출처 ・ N분 전` 12/500/16 · 2단 색(`.64`) |
| 국내 | 메타 줄 끝 공시/시황 칩 |

#### 썸네일

| Property | Value |
|---|---|
| 위치 | 오른쪽 |
| Size | 72 × 60 |
| Border Radius | 6 |

### 세 자리 (FR-2)

| 자리 | 표시 |
|---|---|
| 코인 프리뷰 | 같은 뉴스 행 |
| 국내 프리뷰 | 같은 뉴스 행 |
| 국내 상세 `오늘 소식` | 같은 뉴스 행 |
| 프리뷰 | 한 장 · 자리 높이를 행 높이에 맞춘다 |

### 뉴스 상세 모달 (FR-3)

#### Layout

| Property | Value |
|---|---|
| 폭 | 680 |
| 위아래 | 40 |
| Border Radius | 16 |
| 막 | `rgba(0,0,0,.2)` |
| 면 | 흰 면 |
| 구성 | 머리 → 관련 종목 칩 줄(본문 첫 줄 · 가로 밀기) → 본문(본문 칸만 스크롤) |

#### 머리

| Property | Value |
|---|---|
| 제목 | 18/700/24 |
| 제공처 · 시각 | 13/500/20 |

#### 관련 종목 칩

| Property | Value |
|---|---|
| 줄 | 가로 스크롤 |
| 칩 높이 | 28 |
| Border Radius | 999 |

### 국내 갈래 (FR-4)

| 대상 | 표시 |
|---|---|
| 머리 | 제목 · 제공처 · 시각 |
| 칩 | 공시/시황 칩 · 관련 종목 칩(이름 · 등락률 — BFF 값, 누르면 그 종목 상세) |
| 본문 | 찾은 본문(못 찾으면 그 안내 — `FE-REQ-068`) |
| 목록 | 같은 종목 오늘 소식(누르면 모달 안에서 바뀜) |

### 코인 갈래 (FR-5)

| 대상 | 표시 |
|---|---|
| 머리 · 칩 | 제목 · 관련 코인 칩 |
| 썸네일 | 있으면 폭 100% · 모서리 16 |
| 요약 | 제목을 되풀이하면 그리지 않는다 |
| 본문 | 찾은 기사 본문(못 찾으면 요약 그대로 — `FE-REQ-068`) |
| 버튼 | `원문 보기`(새 탭) |
| 목록 | 주요 뉴스 |

### 주소와 닫기 (FR-6 · FR-7)

| 항목 | 동작 |
|---|---|
| 주소 | `?news=<id>` — 새로고침 · 뒤로가기로 열고 닫힘(페이지 이동 0) |
| 열 때 | 제목에 포커스 · 포커스 가둠 |
| 닫기 | Esc · 배경 · 닫기 버튼 · 뒤로가기 · 닫으면 연 행으로 포커스 |

### 390 웹뷰 (FR-8)

| 항목 | 표시 |
|---|---|
| 모달 | 같은 내용을 바텀 시트(`BottomSheet`)로 |

### 문구와 측정 태그

| 항목 | 표시 |
|---|---|
| 뉴스 행 | 측정 태그 칩(`NewsRow` · `NewsArticleView.tag`) |
| 검색 모달 뉴스 | 태그 없음 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현(FR-1): `entities/market/ui/NewsRow` → `entities/market/ui/News/NewsRow` — 행 전체 버튼 · 썸네일 `@repo/ui` `Image` · 메타 색은 2단 `.64`(3단 `.47` 은 글자에 안 쓴다)
  - 구현(FR-2): 세 벌 → 한 벌 · `MarketNewsPreview` · `KrStockNews` · `NewsBadge` 오타(`alignItems: "cetner"`)는 소비처 0 이 돼 파일째 삭제(`77fbd19b`)
  - 구현(FR-3): `@repo/ui` `Modal` `size="article"` · `features/read-news` 대신 `entities/market/ui/News/NewsModal`(미리보기가 entities 층이라 feature 를 부를 수 없다 · 모달은 표시 + 주소 상태뿐 — 뮤테이션 0) · 면 `#FBFCFD` 는 패널 색 토큰(`FE-REQ-047` FR-14) 전이라 흰 면 · 칩 줄은 머리 아래 고정 · 오른쪽 64 페이드 대신 본문 첫 줄
  - 구현(FR-4 · 5): 옛 "본문 · 원문 링크 칸 없음(원천에 없다 · `ADR-009`)" · "`content` 본문은 싣지 않는다(사용자 결정 D3)" 는 2026-11-09 정정 — 본문 · 원문 버튼은 `FE-REQ-068`(`ADR-009` 개정). 원문 보기는 `noopener noreferrer`
  - 구현(FR-6): `useNewsModal` — 열 때 `push`(뒤로가기 = 닫기) · 모달 안 전환 `replace` · 닫기는 연 것이면 `back`, 주소로 들어왔으면 쿼리만 지움(원안은 `router.replace`)
  - 구현(FR-7): 포커스 가둠 · Esc(`Modal`) · 칩은 링크 · 칩 줄 키보드 스크롤 · 참고 화면은 포커스를 `<body>` 로 돌리지만 우리는 연 행으로 돌린다
  - 구현(FR-8): 남음 — 지금은 같은 모달이 358 폭으로 선다(넘침 0), 시트로 바꾸는 것은 다음 · `screen-mobile.md`
  - 구현(FR-9): 짝 BFF `GET /api/app/market/kr/:code/news/:serial`(원안, 관련 종목 이름 · 등락률 붙임) 대신(새 경로 `/news/:serial` 은 만들지 않았다) **새 경로 없음** — 기존 오늘 소식 항목에 `related`(이름 · 등락률)를 실어 모달이 목록 값으로 연다(서버 하위 쿼리 · BFF 칸 셋). 코인은 기존 목록(6건). `BFF-REQ` · `SRV-REQ` 짝 REQ 를 착수 때 번호 매김
  - 구현: 커밋 `5924a94f`(조사) · `5d6f18f8`(서버) · `d9726f50`(BFF) · `e8e02b90`(ui) · `c274feaa`(FE) · `77fbd19b`(죽은 파일)
  - 확인(Acceptance 남은 것): 실측 표(리서치 §2 · §3)와 계산 스타일 대조 — 행 · 모달 값 차이 0(색 2단 · 막 색 · 모서리는 우리 규칙 · 토큰 쪽으로 적은 차이만) · 세 자리가 같은 컴포넌트(grep — 옛 행 마크업 0) · 모달에 `content` 0 · Esc · 배경 · 닫기 · 뒤로가기 · 새로고침 · 포커스 복귀 Playwright · 1024 ~ 1600 넘침 0 · 390 웹뷰 바텀 시트 · axe 새 요소 0
  - 결정: 사용자 결정 대기 — 리서치 문서 §7 D1 ~ D4
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — 뉴스 줄 글자 · 면 하드코딩을 토큰으로 — 값 같음
- **2026-11-19**: F003 v2 순서 3(`feat/f003-v2-s3-plan-screen`, 루트 `F003-v2-s3-plan-screen-slice.md`)이 이 REQ 의 파일을 걸침 — `ROUTES.plan` 한 줄. 이 REQ 의 FR 은 그대로
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침 — `ROUTES.alerts` 한 줄. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-18**: F006 포지션 2단계 짝(`feat/f006-position-trades`, 파일만 걸침) — `@repo/web-shared/config` `routes.ts` — `portfolioTransactions` 경로 한 줄. 이 REQ 범위 동작 무변경
- **2026-11-18**: 이 REQ 머리의 파일에 F006 코치 대화 1단계가 더해졌다(대화 경로 · 메뉴 한 줄 · 엔드포인트 등) — 이 REQ 범위 · 계약 변경 0. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-11-17**: **F017 v4 순서 6 — 화면 정리**(`feat/f017-v4-s6-screen-cleanup`, 파일만 걸침) — 공용 설정 `routes.ts` — `COACH_MODE_PARAM` 삭제(소비처 0) · 리포트 섹션 `targetWeight` 삭제 · `WHY_MOVED_ANCHOR_ID` 추가(F017 v4 순서 6)
- **2026-11-12**: F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — 뉴스 행(`NewsRow`)에 측정 태그 칩 · `NewsArticleView.tag`. 검색 모달 뉴스는 태그 없음(범위 밖)
- **2026-11-10**: 번들 — 보드가 `NewsModalHost` 를 `?news=` 있을 때만 dynamic 으로(`c914fe2e`): `/investments` 첫 로드 166 → 156 kB(`87eb8083` 의 정적 barrel import 가 +12)
- **2026-11-10**: **새로고침 결함 고침**(`87eb8083`) — 모달 주소에 종목(`?newsOf=`)을 같이 쓰고, 시세 보드의 `NewsModalHost` 하나가 그 종목 목록으로 그린다(프리뷰는 열기만). 코인 · 국내 둘 다 — 프리뷰 hover 종목이 바뀌어도 열린다. 미검증 행 닫음
- **2026-11-10**: `searchNewsToView` — 검색 결과 뉴스를 같은 모달 모양으로(국내 본문은 관련 종목 첫 코드, 공시 · 종목 없음은 본문 찾기 0). 뉴스 모달 "다른 소식" 제목 `moreSearch` · `NEWS_MESSAGES` 를 model barrel 로(`FE-REQ-066` `19539c95`)
- **2026-11-09**: FE-066 · 067(검색 모달 · 머리 내비 — 커밋 `f91a5061`, 루트 `requirements/specs/in-progress/FE-066-067-search-header-slice.md`) — `Modal` 에 `size="search"` · `onEscape` · `initialFocusRef` · 포커스 가둠 안정화(처리기 ref · `open && mounted`) — 뉴스 모달(`article`)도 같은 가둠을 쓴다. 주소로 연 모달이 첫 렌더에 가둠을 놓치던 것도 같이 닫힘
- **2026-11-09**: 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068` 주인) — `NewsArticleView.bodyRef` · 모달 본문 칸(`ArticleBodyBlock`) · 국내 안내 문구 — FR-4 · 5 정정
- **2026-11-09**: FR-4 · 5 정정 — 본문 0 → 본문은 `FE-REQ-068`(사용자 결정 · `ADR-009` 개정)
- **2026-11-09**: to-do → in-progress — FR-1~7 · 9 done(FR-3 · 6 · 9 정정). 남은 것 FR-8(390 바텀 시트)
- **2026-11-09**: 신규(to-do) — 참고 화면 실측 · 데이터 제약 · 설계(`2026-11-09-news-ui-measure.md`)
