---
id: FE-REQ-070
feature: F018
area: frontend
kind: FUNC
title: "투자 > 로그인 없이 투자 화면 기능 정의 — 게스트 토큰 재발급 · 국내 노출 · 로그인 칸 유리막"
priority: high
labels: [기능 정의, 투자]
created: 2026-11-10
revised: 2026-12-03
source: "`FEATURE-018` · `ADR-011` · 짝 `BFF-REQ-055` · `SRV-REQ-056`"
---

## Summary

로그인하지 않은 사용자가 투자 zone(`/investments` · 상세 · `/search`)을 열 수 있게 하는 기능을 정의한다.

시장 조회는 게스트 토큰으로 돌고, 사람 · AI 칸은 로그인 유리막(`SignInGlass`)으로 가린다.

---

## Feature Description

### 게스트 발급 (FR-1)

| 항목 | 동작 |
|---|---|
| 경로 | 셸 route handler `POST /api/session/guest` → 서버 `/api/auth/guest` |
| 쿠키 | `salt_gt` — httpOnly · Lax · path `/` · Max-Age = `expiresIn` |
| 로그인 · 로그아웃 | `salt_gt` 를 지운다 |

### 세션 갱신 (FR-2)

| 상태 | 결과 |
|---|---|
| 로그인 표시(`salt_signed_in`) 있음 | 지금처럼 갱신 |
| 로그인 표시 없음 | 게스트 발급 후 원 요청을 1회 재시도 |
| 발급이 403 | 지금처럼 로그인 화면 |

### 공개 경로 (FR-3)

- `PUBLIC_PATHS` 에 `/investments` · `/search` · `/portfolio` · `/coach`(아래까지)를 둔다.
- 앱 내비가 같은 판정을 읽는다(`isPublicPath` 하나).

### 시장 조회 조건 (FR-4)

| 훅 | 로그인 조건 |
|---|---|
| 시장 데이터(시세 · 국내 · 검색 · 곁 칸 · 업종 · 뉴스 · 본문 · 왜 움직였나 · 차트 · 요약) | 뗀다(게스트 토큰으로 조회) |
| 사람 · AI(관심 · 포트폴리오 · 코치 · 해설 · 성적표 · 거래) | 그대로 |

- 판정 목록은 테스트 표로 고정한다.

### 국내 노출 (FR-5)

- `useKrMarketStatus` 가 게스트에게도 `ok` 를 준다 — 국내 탭 · 머리 메뉴 · 표 · 거래대금 상위가 보인다.
- WS 국내 구독은 로그인 표시 없이도 연다(게스트 쿠키).

### 로그인 유리막 (FR-6)

| 항목 | 동작 |
|---|---|
| 컴포넌트 | `@repo/ui` `SignInGlass` |
| 모양 | 흐림 + 자물쇠 + `로그인하고 {칸} 보기` |
| 돌아올 주소 | `?next=` |
| 아래 내용 | 자리 표시 틀(실데이터 0) |

### 적용 자리 (FR-7)

★(표 행 · 상세 · 검색 줄 — 자물쇠 버튼) · 상세 코치 판단 · 해설 · 거래 기록 · 보유 · `/portfolio` 본문 · `/coach/*` 본문 · 투자 머리 메뉴 사람 항목

### 보이는 문서 (FR-8)

- 공개 경로의 메타 제목 · 설명을 둔다.
- `/search` 는 지금처럼 로봇을 닫는다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 파일 맨 위에 섞여 있던 Changelog 줄을 아래로 옮겼다
  - 구현: 흐린 칸은 `aria-hidden` · 버튼만 포커스 · 스토리 있음
  - 확인(done 당시): 쿠키 0 새 프로필 실화면(`/investments` 코인 · 국내 · 국내 상세 · `/search`) 로그인 화면 0 · 유리막 칸 응답에 사람 · AI 값 0 · 만료 이어 보기 · 발급 403 → 로그인 · 로그인 비소유자(국내 · 판단 보임, 전망 없음) · 390 앱 웹뷰 UA 는 늘 로그인 · `check-types` · `lint` · `test` · 투자 · 셸 zone 빌드 · `build-storybook`. 검증 `reports/checklists/FE-REQ-070.md`
- **2026-11-20**: `FE-REQ-071` 짝(휴대폰 PWA zone) — 공용 레이아웃 문구 파일에 로그인 문구가 셸에서 옮겨 왔다. 동작 변화 없음
- **2026-11-19**: `FE-REQ-049` 상세 재설계가 걸침 — 유리막 자리(한 장 패널 · 주문 전 체크 · 거래 기록)는 그대로, 놓이는 칸만 바뀜(패널 = 개요 탭 · 거래 = 고정 열)
- **2026-11-19**: F003 v2 순서 3(`feat/f003-v2-s3-plan-screen`, 루트 `F003-v2-s3-plan-screen-slice.md`)이 파일을 걸침 — `/plan` 본문도 유리막(`SignInRequired`), 적립은 사람 칸. FR 은 그대로
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침. 공용 레이아웃 문구에 벨 문구. 로그인 없이 보는 화면은 벨을 그리지 않는다(프로필 자리 `로그인`만). 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-18**: F006 포지션 2단계(`feat/f006-position-trades`, 파일만 걸침) — 새 페이지 본문 `PortfolioTransactionsBody` 도 유리막(`SignInRequired`) 뒤. 거래는 사람 칸
- **2026-11-17**: F017 v4 순서 6 화면 정리(`feat/f017-v4-s6-screen-cleanup`, 파일만 걸침) — 목록 미리보기의 유리막은 그대로(시나리오 칸 자리). 원인 칸은 로그아웃이면 자리 없음(`FE-REQ-064` FR-12)
- **2026-11-13**: F017 v4 1e 짝(`FE-REQ-064` · `BFF-REQ-052`) — `SymbolAnalysis.tsx` 유리막(`SignInRequired`) 자리를 시나리오 카드에서 한 장 패널로 옮김(같은 문구 · 높이 480). 동작 변경은 그 자리뿐
- **2026-11-13**: F017 v4 순서 1a 짝(`feat/f017-v4-s1-scenario-always`) — 시나리오 카드도 사람 · AI 칸 가르개(`SignInRequired`) 뒤로. 로그인 없이 보면 유리막 `로그인하고 다음 시나리오 보기`. 주인 REQ `SRV-REQ-053` FR-10 · `BFF-REQ-052` FR-4 · `FE-REQ-064` FR-8
- **2026-11-10**: 초안 · 구현 · 실화면 확인 → done(`e958e506`). 실화면 결함 둘(첫 방문 401 · 게스트 검색 멈춤) 같이 고침. 이전에는 비로그인 차단이 두 곳 — `PUBLIC_PATHS` 밖 401 → 로그인 화면(`refreshSession`), 조회마다 `enabled: useHasSession()`(약 86곳)
