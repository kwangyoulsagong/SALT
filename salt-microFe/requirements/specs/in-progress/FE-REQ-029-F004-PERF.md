---
id: FE-REQ-029
feature: F004
area: fe
kind: PERF
title: "투자 > F004 AI 코치 추천 웹 성능 정의"
priority: high
labels: [성능 정의, 투자, fe, performance, budget, streaming, polling, bundle]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 화면의 성능 예산 · LLM 경로 · 폴링 · 스트리밍 · 리렌더 · 번들 · 관측 요구사항을 정의한다.

급소는 LLM 경로(20s)와 폴링이 방치되는 것이다. 계산은 전부 서버이므로 렌더 부하는 낮다.

## Requirements

### 예산

| 지점 | 예산 | 비고 |
|---|---|---|
| 코치 탭 첫 페인트 | 400ms | 최신 insight 읽기 |
| 추천 카드 페인트 | 400ms | Suspense 밖 또는 첫 블록 |
| 성적표 표 | 600ms | |
| 익절 플랜 | 500ms | detail 에 포함 |
| 행동 기록 | 500ms | detail 에 포함 |
| 전체 완료 | 800ms | |
| preflight (버튼 → 결과) | 300ms | |
| 피드백 (낙관적) | 0ms 체감 | |
| 재생성 (202) | 300ms | 이후 폴링 |
| 폴링 완료까지 | 최대 30초 | |
| `explain` | 20s 상한 | LLM. 예산이 아니라 상한 |
| 클라이언트 JS 증가분 | 40KB gzip 이하 | 차트 없음(코치 리포트) |
| 패널 — 행 선택 → 판단 페인트 | 300ms | BFF 200ms + 렌더 |
| 패널 — 모드 전환 | 50ms · 요청 0건 | 이미 받은 두 모드 |
| 상세 분석 페이지 첫 페인트 | 600ms | Hero · 차트 먼저 |
| 차트 오버레이 선 3개 | 추가 페인트 16ms 이내 | 기존 차트 위 |
| 패널 · 상세 클라이언트 JS 증가분 | 25KB gzip 이하 | 차트 라이브러리 추가 0 |

### 급소 1 — LLM 경로

| 항목 | 요구사항 |
|---|---|
| 자동 호출 금지 (FR-1) | `explain` 을 자동 호출하지 않는다. 종목 전환마다 부르면 20s 요청이 쌓인다 |
| 버튼 클릭 (FR-2) | 버튼 클릭으로만. 클릭 중 `Button loading`(흐려지지 않는다) |
| 취소 (FR-3) | `AbortSignal` 로 화면 이탈 시 취소한다. 20s 요청이 남으면 서버 커넥션을 먹는다 |
| 재클릭 (FR-4) | 같은 종목 재클릭을 막는다(진행 중 버튼 비활성). 서버 5분 캐시가 있지만 요청 자체를 줄인다 |
| 화면 (FR-5) | `explain` 진행 중 다른 조작이 막히지 않는다. 화면이 멈추지 않는다 |

### 급소 2 — 폴링

| 항목 | 요구사항 |
|---|---|
| 중단 조건 (FR-10) | 중단 조건 없는 폴링을 만들지 않는다 |
| 간격 · 횟수 (FR-11) | 간격 2초, 최대 15회(30초). 초과 시 중단 + 재시도 버튼 |
| 백그라운드 (FR-12) | 탭 백그라운드에서 멈춘다 |
| 취소 (FR-13) | `AbortSignal` 연결 |
| 리렌더 (FR-14) | 폴링 중 화면이 리렌더되지만 카드가 다시 만들어지지 않는다 |
| 분포 측정 (FR-15) | 폴링 횟수 분포를 측정한다. 15회에 몰리면 생성이 30초를 넘고 있다 |

### 스트리밍

| 항목 | 요구사항 |
|---|---|
| 추천 카드 먼저 (FR-20) | 추천 카드를 가장 먼저 보여준다. 이 화면의 핵심이다 |
| Suspense (FR-21) | 성적표 표 · 행동 기록을 Suspense 로 감싼다 |
| 경계 수 (FR-22) | 5개 이하 |
| 스켈레톤 (FR-23) | 높이 = 실제 블록 높이 |
| 측정 (FR-24) | 첫 블록 / 전체 완료 시각을 측정해 기록한다 |
| 이득 판정 (FR-25) | `detail` 이 1회 호출이므로 블록 분리 이득이 작다. 스트리밍이 값을 내는지 측정으로 판정한다 |

### 리렌더

| 항목 | 요구사항 |
|---|---|
| 피드백 (FR-30) | 낙관적 갱신이 카드만 리렌더한다. 화면 전체가 아니다 |
| preflight (FR-31) | 입력이 다른 블록을 리렌더하지 않는다 |
| 정렬 (FR-32) | 성적표 표가 정렬 가능하면 정렬이 표만 리렌더한다 |
| `memo` (FR-33) | `memo` · `useMemo` 를 예방적으로 붙이지 않는다 |
| key (FR-34) | 후보 목록 · 리스크 목록의 key 에 index 를 쓰지 않는다 |

### 번들

| 항목 | 요구사항 |
|---|---|
| 증가분 (FR-40) | 클라이언트 JS 증가분 40KB gzip 이하. 차트가 없어 가볍다 |
| `"use client"` (FR-41) | 잎에 한정한다. 피드백 버튼 · preflight 폼 · 재생성 버튼 · 성향 폼만 클라이언트. 카드 · 성적표 · 익절 · 행동기록은 서버 컴포넌트 |
| import (FR-42) | `@repo/ui` subpath import. barrel 로 다시 묶지 않는다 |
| 의존성 (FR-43) | 신규 의존성 증가분을 PR 에 적는다 |

### 접근성 성능

| 항목 | 요구사항 |
|---|---|
| 늦게 오는 블록 (FR-50) | `aria-busy`, 도착 시 해제 |
| 폴링 낭독 (FR-51) | 폴링 중 스크린리더가 매 2초 낭독하지 않게 `aria-live` 를 쓰지 않는다. 완료 시에만 알린다 |
| `explain` 진행 (FR-52) | 로딩 상태를 스크린리더에 알린다(`aria-busy` + `Button loading`) |

### 패널 · 상세 분석 페이지

근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` D2 · D3 · D7 · B3.

| 항목 | 요구사항 |
|---|---|
| 요청 취소 · 디바운스 (FR-70) | 패널은 행 선택마다 불린다. 이전 요청 취소 + hover 150ms 디바운스(`FE-REQ-028` FR-82) — 표를 훑을 때 요청이 쌓이지 않는다 |
| 모드 전환 (FR-71) | 요청 0건 · 리렌더는 패널 안이다. 시세 표가 리렌더되지 않는다 |
| 판단 블록 대기 (FR-72) | 패널 판단 블록이 도착하기 전 차트 · 게이지 · 뉴스를 막지 않는다. 판단 블록만 스켈레톤(높이 고정 — CLS 0) |
| 오버레이 선 (FR-73) | 기존 차트 컴포넌트의 가격선 기능으로 그린다. 새 차트 라이브러리 0 |
| 상세 분석 페이지 (FR-74) | Hero · 차트를 먼저, 코치 카드 · 수익 플랜을 Suspense 로. 해설은 버튼 전까지 요청 0 |
| `"use client"` 범위 (FR-75) | 모드 스위치 · 패널 조회 훅 · 해설 버튼 · 주문 전 체크 폼 · 관심 추가 버튼에 한정한다. 구간 표 · 적중률 줄 · 판단 블록은 표시 전용이다 |
| 관측 (FR-76) | 행 선택 → 판단 페인트 p95, 패널 요청 취소율, 모드 전환 요청 수(0 이어야 한다), 상세 첫 페인트, 모드별 꼬리표 비율(사유별), 해설 클릭률 (`FEATURE-017` v2) |

### 관측성

| 항목 | 요구사항 |
|---|---|
| 측정 (FR-60) | 첫 페인트, 블록별 완료, `explain` 호출 수 · 지연 · 취소율, 폴링 횟수 분포, preflight 지연, 꼬리표 비율(종목 판단 · 사유별) · 저장 추천 미렌더율, 번들 크기 (`FEATURE-017` v2) |
| 꼬리표 비율 (FR-61) | 종목 판단은 비지 않는다 — 꼬리표 비율이 높으면(특히 `stale_inputs` · `track_record_unavailable`) 데이터 결함이다 (`FEATURE-017` v2) |
| 성능 수정 커밋 (FR-62) | before/after 수치를 남긴다 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경: v2 대체(2026-11-10, `FEATURE-017` v2 · `ADR-010` v2) — 종목 판단은 숨기지 않는다. 판단 · 관측 · 성적 · 실패사례는 늘 나가고 예전 막힘 사유는 꼬리표 `caveats[]`. 3종은 늘 다 있어야 한다(비면 막지 않고 과거 검산으로 채운다). 바뀐 FR: FR-60 · FR-61 · FR-76(지표 이름). 저장 추천 카드 게이트 · 전망 게이트는 그대로. 옛 지표: 모드별 게이트 미렌더율(FR-76), 게이트 미렌더율(FR-60 · FR-61 — "대부분 차단되면 화면이 비어 보이고, 그건 데이터 문제다")
  - 배경: 2026-10-29 전수 조사 — FR-41 "서버 컴포넌트 조회" 는 클라이언트 조회로 다르게(`FE-REQ-027` FR-60 과 같은 이유)
  - 배경: 선행 `FE-REQ-026`~`028` · `BFF-REQ-026`(BFF 성능). 규칙 `performance-frontend.md` · `streaming-ssr.md`. 수용 기준 요약: 코치 탭 첫 페인트 p95 < 400ms · 전체 완료 p95 < 800ms · 패널 행 선택 → 판단 페인트 p95 < 300ms · 상세 분석 페이지 첫 페인트 p95 < 600ms · `"use client"` 는 잎 4개(코치 리포트) + 5개(패널 · 상세, 2026-09-21)
  - 배경: 수용 기준 — `explain` 버튼이 `loading` 이고 흐려지지 않는다
  - 결정(열린 질문): `detail` 이 1회 호출이라 스트리밍 이득이 작다(FR-25) — 측정 후 Suspense 를 걷어낼 수 있다. `explain` 을 아예 만들지 않을 수도 있다(`detail` 의 `explanation`(생성 시 저장)이면 충분, 즉석 해설은 프리뷰용이었다 — PM 확인 필요). 지표 미렌더율이 높으면 화면이 거의 비어 보이는데 UI 는 UI REQ 의 문제이고 성능 측정이 그 신호를 준다
- **2026-11-20**: `FE-REQ-072` 가 걸침(`feat/fe-req-072-mobile-screens`) — 코치 카드 근거 줄(`CoachBlock` `claimItem`)에 `/m` 값(글자 13)만 더했다 — 데스크톱 값 그대로. 루트 `requirements/specs/done/F019-s2-mobile-screens-slice.md`
- **2026-11-19**: 파일만 걸침(`feat/f006-pc-panel-grid`) — `CoachBlock.css.ts` 막힌 카드 보조 글 색(`FE-REQ-047` FR-13). 이 REQ 동작 무변경
- **2026-11-18**: 이 REQ 머리의 파일에 F006 코치 대화 1단계가 더해졌다(대화 경로 · 메뉴 한 줄 · 엔드포인트 등) — 이 REQ 범위 · 계약 변경 0. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-11-17**: **F017 v4 순서 6 — 화면 정리**(`feat/f017-v4-s6-screen-cleanup`, 파일만 걸침) — 판단 카드와 같이 죽은 스타일(점수 줄 · 요약 줄 · 구간 머리 · 거래소 줄 · 꼬리표 줄) 지움(F017 v4 순서 6 · `FE-REQ-064` FR-12)
- **2026-11-10**: F017 v2 단계 1(`f7ce96dc`) — 꼬리표 줄 스타일 `caveatLines`(AA 진한 회색). 지표 이름(미렌더율 → 꼬리표 비율)은 계측 붙일 때
- **2026-11-10**: v2 대체 표시 — FR-60 · FR-61 · FR-76(지표 이름) (`FEATURE-017` v2 · `ADR-010` v2)
- **2026-11-10**: `FE-REQ-069`(`f193c6aa` · `29b9a212` · `c914fe2e`) 운영 빌드 — `/investments` 165(아침 `87eb8083`) → **156 kB** · `/portfolio` 148(새) · `/coach/report` 149 → 148 · `/search` 168 → 169
- **2026-11-10**: 검색 모달 2단계(`19539c95`) — 투자 zone 운영 빌드 `/search` 첫 로드 158 → **167 kB**(+9, 예산 40 안) · `/investments` 153 · `/coach/report` 149 · `/investments/[symbol]` 153 그대로
- **2026-11-09**: FE-066 · 067(검색 모달 · 머리 내비 — 커밋 `b37bf890`, 루트 `requirements/specs/in-progress/FE-066-067-search-header-slice.md`) — 검색 모달 번들(worktree 운영 빌드 main ↔ HEAD 첫 로드) — `/investments` 152 → 153 · 상세 152 → 153 · `/coach/report` 148 → 149 · `/search` 160 → 158 kB
- **2026-11-09**: F016 단계 C + FE-065 번들(worktree 운영 빌드, main 대조) — `/investments` 5.28 → 5.3 → 5.31 kB · `/investments/[symbol]` 4.08 → 4.09 → 4.12 kB · 첫 로드 152 · 151 kB 그대로
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 번들 최종(`378d8a1c`) — 앱 탭이 `CrossZoneLink` 를 쓰며 0.1~0.2 KB 더: `/investments` 196.7(+3.6) · `/coach/report` 192.2(+2.7) · `/search` 209.6(+3.7) KB
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 번들(PERF) — 투자 zone 화면에 앱 내비게이션. Next 표: `/investments` 159 → 139 · `/investments/[symbol]` 138 · `/coach/report` 135 · `/search` 157(main 대조). **HTML 이 싣는 JS gzip**: `/investments` 193.1 → 196.5(+3.4) · `/coach/report` 189.5 → 192.0(+2.5) · `/search` 205.9 → 209.4(+3.5) KB(최종 HEAD `5c7218e9`)(`5a86dafa` · `e0bce695`)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 번들 — 투자 화면이 투자 zone(`apps/web-investment`)으로: `/investments` 5.33 kB · 첫 로드 159 kB(전 셸 154 — 공용 레이아웃 프로필 메뉴 · 타일 수정) · `/investments/[symbol]` 138(같음) · `/coach/report` · `/coach/signals/*` 135(전 131) · **새 페이지 `/coach/settings` 135 kB**(셸 `/settings` 에서 옮김) · 공용 104 kB. 경계 수 무변경(리포트 맨 위 "내 보유" 패널은 리포트와 따로 부르는 카드 — Suspense 경계 아님) · 새 의존 0
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 코치 설정 `/settings` → `/coach/settings`(셸 `/settings` 는 링크 목록)(`08a3aabf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 3개(경로 이동 내용 무변경 1 · 수정 2 · 추가 0 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- **2026-11-02**: `d57f10fb` fix(fe): 번들 — `/investments` 7.41 kB · 154 kB 그대로(CSS 만)
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): 번들 — `/investments` 7.42 kB · 첫 로드 154 kB · `/investments/[symbol]` 137 kB, 직전 기록과 같음(띠는 지연 조각, 옛 지수 · 일정 잎 삭제) · 새 의존 0
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): 번들 — `/investments` 154 kB · `/investments/[symbol]` 137 kB, 직전 기록과 같음(새 코드는 지연 조각) · 새 의존 0
- **2026-11-02**: F008 해설 근거 — `/investments/[symbol]` 3.06 kB · 첫 로드 137 kB 그대로(해설 출처 칩 링크 · 시각). 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-10-30**: F004 슬라이스 20 — `/coach/report` 1.65 → 1.66 kB · 첫 로드 130 kB 그대로(리스크 종목별 칩). 루트 `requirements/specs/done/F004-risk-asset-filter-slice.md`
- **2026-10-30**: F004 슬라이스 19 차트 1주 탭 — `/investments/[symbol]` 라우트 3.07 kB · 첫 로드 137 kB(슬라이스 16 기록과 같음). 1주 조회는 탭을 누를 때만 — 첫 로드 차트 요청은 5분봉 1회 그대로. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-30**: F004 슬라이스 18 — `/settings` 첫 로드 130 kB(`/coach/report` 130 kB 와 같은 `ssr:false` 위젯 청크) · 라우트 1.79 kB. 페이지 경계 상수 `SETTINGS_PAGE` 한 벌(520px — 코치 · 보기 · 내 기준 세 패널 실제 높이). 경계 1개
- **2026-10-30**: F004 슬라이스 17 — `/coach/signals/[signalType]` 첫 로드 130 kB(리포트와 같은 `ssr:false` 위젯 청크) · `/coach/report` 1.59 → 1.65 kB(130 kB 그대로). 페이지 경계 상수 `SIGNAL_EVIDENCE_PAGE` 한 벌(리포트와 같은 320px)
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-23**: 슬라이스 15 후속 — 상세 134 → 113 kB · 리포트 134 → 109 kB. SEO 머리 서버 렌더 중 161 kB 회귀를 서버 컴포넌트 · 배럴 규칙으로 닫음
- **2026-09-22**: 상세 분석 슬라이스 — 프로덕션 빌드 실측 차트 p95 534ms(예산 600) · CLS 0.004 · 상세 전용 지연 청크 +9.0 KB gzip. FR-71 · 행 선택 p95 는 미측정 유지
- **2026-09-22**: FE 패널 슬라이스 착수 — `to-do → in-progress`. 패널 FR-70~72 · FR-75 실측
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. 예산에 패널 행 선택 · 모드 전환 · 상세 분석 페이지 · 오버레이 추가. 신규 FR-70~76(취소/디바운스 · 모드 전환 무요청(D3) · 판단 블록만 스켈레톤 · 기존 차트로 오버레이(D2) · 해설 버튼 전 무요청(B3) · 잎 한정 · 관측)
