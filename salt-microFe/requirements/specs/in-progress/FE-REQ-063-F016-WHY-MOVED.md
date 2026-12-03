---
id: FE-REQ-063
feature: F016
area: frontend
kind: UI
title: "투자 > 왜 올랐을까 · 떨어졌을까 · 시장 상태 띠 · 상태 칩 · 국내 오늘 소식 · 장중 수급 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved.md
---

## Summary

`FEATURE-016` 화면의 UI를 정의한다. 투자 zone(`domain-invest`)의 국내 종목 상세 · 코인 상세 · 시장 표 · 국내 요약 띠에 시장 상태 띠, 상태 칩, 국내 오늘 소식, 장중 수급, 표 행 "왜?" 칩, 원인 → 근거 → 결과 흐름이 들어간다.

보여 줄 값 · 문장 · 보일지 여부는 전부 BFF/서버가 정하고 프론트 상수는 0이다.

---

## Layout Explanation

### 시장 띠 (FR-2)

#### Layout

| Property | Value |
|---|---|
| 위치 | 국내 요약 띠 위 · 국내 상세 머리 |
| 내용 | 서킷브레이커 · 사이드카 |
| 걸린 것 | 막힘 안내 줄 |
| 오늘 끝난 것 | 장 상태 줄 회색 한 줄 |
| `source=inferred` | `추정` 표시(이유는 툴팁) |

### 상태 칩 (FR-3)

#### Layout

| Property | Value |
|---|---|
| 칩 종류 | VI(정적 · 동적, 해제 시각) · 임시정지 · 거래정지 · 시장경보 · 관리 · 정리매매 · 단기과열 |
| 정지 · 단일가 중 | 값 옆 `마지막 체결 HH:MM:SS`(그때는 `N분 전 시세` 칩 대신) |
| 상세 머리 정지 줄 | `{이유} · 마지막 체결 HH:MM:SS`(서버 `lastTradeAt`) |
| 3분 지난 시세 | 기존 배지를 넓혀 쓴다(새 컴포넌트를 만들기 전에 기존 것 — done 체크리스트 §2-1) |

### 오늘 소식 — 국내 상세 (FR-4)

#### Layout

| Property | Value |
|---|---|
| 항목 | 제목 · 제공처 · 시각 · 공시/시황 칩 |
| 제목 | 링크 없음(원천에 없다) · 긴 제목 줄바꿈 |
| 제공처 | 칩과 같은 이름(`공시`)이면 한 번만 |
| 하단 | 마지막 수집 시각 |
| 국내 프리뷰 | 코인 뉴스 프리뷰와 같은 카드 — 제목 한 줄 · 제공처 · `N분 전` · 공시/시황 배지. 링크 · 요약은 원천에 없다 |
| 행 | 뉴스 행 한 벌 · 누르면 상세 모달(`FE-REQ-065`) |

### 장중 수급 — 국내 상세 (FR-5)

#### Layout

| Property | Value |
|---|---|
| 위치 | 투자자 수급 카드 머리 |
| 줄 | `오늘 프로그램 순매수 · HH:MM 기준 ±N억`(매수 · 매도 · 수량은 툴팁) |
| 값 없음 | 줄 없음 |
| 외국인 · 기관 장중 | 원천 없음 — 없다 |

### 시장 표 (FR-6)

#### Layout

| Property | Value |
|---|---|
| 행 상태 칩 | VI · 정지 · 경보 — 간결 모드(칩 2개 + `+N`, 마지막 체결은 정지 칩 안) |
| `왜?` 칩 | 서버가 카드 조건으로 정한 행에만 · 누르면 상세의 원인 줄(`#why-moved`)로 |

### 원인 → 근거 → 결과 (FR-9)

#### Layout

| Property | Value |
|---|---|
| 상세 | 시나리오 패널의 한 줄(`FE-REQ-064` FR-9 ②) |
| 목록 오른쪽 미리보기 | 원인 한 줄 + 근거 둘(숫자 · 평소 대비 · 이름 출처). 출처를 지운 한 문장만 보이지 않는다 |
| 검사 | 문장 속 등락 숫자가 지금 값과 다르면 그리지 않는다(서버 검사 `SRV-REQ-052`) |

### 문구 (FR-7)

| 대상 | 규칙 |
|---|---|
| 문장 | 인과 단정 · 앞날 · 매매 지시 0(문구 grep) · 해요체 |
| AI 표시 문구 | 서버 코드 → `messages.ts` |

### 상태 (FR-8)

| 상태 | 표시 |
|---|---|
| 로딩 | ① ② 먼저 · ③ `정리하는 중` |
| 실패 | 실패 줄 |
| 390 웹뷰 | 한 열 |
| 1024 ~ 1600 | 넘침 0 |
| 모션 | 줄인 모션(막대 등장만) · axe |
| 비소유자 국내 | 0 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - FR-1(카드 ① 분해 막대 · ② 사실 목록 · ③ 한 줄 + 인용 `[n]` + AI 표시) 은퇴: 왜 움직였나 카드 · 미리보기 카드는 2026-11-17 삭제(한 장 패널 ② 줄로 대체)
  - 구현(FR-2): `entities/market` `KrMarketActionBanner` — 걸린 것 = `StatusLine` blocked(읽어 주기)
  - 구현(FR-3): `KrQuoteBadges` 넓힘 — 칩 넷 · VI 종류 · 마지막 체결 칩. 옛 줄이 시세 받은 시각을 마지막 체결로 쓰던 것을 서버 `lastTradeAt` 으로 정정
  - 구현(FR-4): `pages/investment-detail` `KrStockNews` — 시세 사실 줄 아래 · 코치 판단 위, 칩은 `@repo/ui/badge`, 2분 재조회. 국내 프리뷰 `KrNewsPreview`. 뉴스 행 한 벌 · 상세 모달 `FE-REQ-065`
  - 구현(FR-5): 기존 `KrInvestorFlows` 카드 머리 · 5분 재조회
  - 구현(FR-6): `WhyMovedRowChip` — 서버 `moveCard` 행만 · `#why-moved` · 표 간결 모드
  - 구현(FR-9): `WhyMovedPreview` · `WhyMovedCard` `MoveSummaryLine`(②③) · `WhyMovedCard` 는 시나리오 패널 한 줄로(`FE-REQ-064` FR-9 ②)
  - 확인: 단계 A done(2026-11-06) · 단계 B done(2026-11-06) · 단계 C done(2026-11-09) · 단계 D ③ done(2026-11-12) — 실화면 1024~1600 · 390 웹뷰 넘침 0 · axe 새 요소 0 · 실패 · 빈 · 비소유자 · 만료 세션 · Playwright(ok · pending · quiet · guard_blocked · 낡은 인용 route 강제, 실데이터 국내 3 · 코인 1) · 번들 상세 첫 로드 153kB(`FE-REQ-029`)
  - 은퇴한 FR-1 옛 동작: 원천 `unavailable` 은 그 줄만 · `show` 면 카드 아니면 접힌 한 줄 · 인용 `[k]` → 번호 칩(누르면 그 사실 줄 · `:target` 바탕) · `ai` 면 `ADR-009` §3 AI 표시 · `pending` `정리하는 중` · 프리뷰 720 폭 · Playwright `route` 강제 · `source=inferred` 는 `inferred` 표시
  - 배경: 루트 `requirements/specs/done/F016-A-market-status-tags-slice.md` · `requirements/specs/done/F016-B-kr-news-flows-slice.md` · `requirements/specs/done/F016-C-move-split-facts-slice.md` · 계약 영향 `BFF-REQ-051` · `FE-REQ-041`(국내 화면) · `FE-REQ-050`(요약 띠) · 디자인은 기능만(사용자 2026-11-09 "디자인 개선은 추후 스펙") · 전 영역 계획 `requirements/specs/in-progress/F017-v4-one-panel-global-plan.md`
- **2026-11-19**: `FE-REQ-049` 상세 재설계가 걸침 — 국내 투자자 수급이 "투자자" 탭으로 · 표 폭 상한 640 · 열 간격 24 · 패널 머리 44
- **2026-11-17**: **F017 v4 순서 6 — 화면 정리**(`feat/f017-v4-s6-screen-cleanup`, 파일만 걸침) — 왜 움직였나 카드 · 미리보기 카드 삭제 — 원인 → 근거 → 결과는 한 장 패널 ② 줄 · 목록 미리보기 원인 칸(`MoveCauseFlow`). 표 "왜?" 칩 앵커(`WHY_MOVED_ANCHOR_ID`)는 공용 설정으로 옮겨 패널 원인 줄을 가리킨다(F017 v4 순서 6 · `FE-REQ-064` FR-12)
- **2026-11-13**: F017 v4 1e 짝(`FE-REQ-064` · `BFF-REQ-052`) — `WhyMovedCard.tsx`(머리 주인) `hideCause` — 패널이 원인 칸을 그리는 자리에서 끈다(① 분해 · ② 사실은 그대로). 동작 변경은 그 자리뿐
- **2026-11-13**: **F017 v4 순서 1b**(`feat/f017-v4-s1-scenario-always`) FR-9 **일부** — `WhyMovedCard` 맨 위 원인 → 근거 → 결과 세로 칸(단계 배지 · 단계를 정한 근거 굵게 · 이름 출처 칩 · 용어 풀이 · 다른 가능성 접힘) · 소식 원인은 아래 그 사실 줄로 이음 · 미리보기는 ③ 이 없을 때 '가장 유력 · 머리말'. 결과 칸이 오늘 등락을 말하면 아래 같은 숫자 줄을 뺀다. 접힌 카드 요약에 heading 역할(axe heading-order — main 에도 있던 결함). 패널로 옮기는 것은 순서 1e
- **2026-11-13**: **v4**(`requirements/specs/in-progress/F017-v4-one-panel-global-plan.md`) — FR-9 원인 근거 결과 모양 · 프리뷰 출처 이름 · 상세 카드는 시나리오 패널로
- **2026-11-12**: 단계 D 마무리 — FR-7 문구 grep 0 · `i18n-policy` 원인 단정어 줄(`ADR-009` §5) · AI 표시 대비(axe)
- **2026-11-12**: 단계 D — FR-1 ③ done. 실화면 1440 · 390(앱 웹뷰 UA) · 코인 상세 · 프리뷰 · 상태 5종(route) · 넘침 0
- **2026-11-12**: F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — 왜 움직였나 사실 줄 아래 측정 태그 칩(소식만 · `NewsTagChips` 한 벌). 분해 · 사실 순서는 그대로
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/domain-invest/src/pages/investment-detail/ui/KrInvestorFlows.tsx` — "국내 소유자 전용" 주석 정정(`ADR-011`)
  - `salt-microFe/packages/domain-invest/src/pages/investment-detail/ui/KrStockNews.tsx` — "국내 소유자 전용" 주석 정정(`ADR-011`)
  - `salt-microFe/packages/domain-invest/src/pages/investment-detail/ui/KrWhyMoved.tsx` — "국내 소유자 전용" 주석 정정(`ADR-011`)
- **2026-11-09**: 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068` 주인) — `KrStockNews` 가 `krNewsToView` 에 종목 코드를 넘긴다(본문 경로 `bodyRef`)
- **2026-11-09**: 확인 2회차 — 결함 1: 국내 프리뷰 "오늘 소식" 제목이 블록 밖이라 꺼짐 · 404 때 제목만 남았다 → 블록 안으로
- **2026-11-09**: FR-4 오늘 소식 · 국내 프리뷰 — 뉴스 행 한 벌 · 상세 모달로(`FE-REQ-065`)
- **2026-11-09**: 단계 C — FR-1(①②) · FR-6 · 프리뷰 한 줄 · 국내 프리뷰 오늘 소식. 실화면 1024~1600 · 390 웹뷰 넘침 0 · axe 0
- **2026-11-06**: 확인 2회차 — 결함 1(표 행 칩이 가격 열을 밀어냄) → 표 간결 모드(칩 2 + "+N" · 마지막 체결은 정지 칩 안). 1024~1600 넘침 0 · 실패 · 비소유자 · 만료 세션
- **2026-11-06**: in-progress — 단계 A(FR-2 · 3) done. 실화면 · axe(새 요소 0) · 390 웹뷰 · 번들 증가분은 체크리스트
- **2026-11-06**: 단계 B done — FR-4 · FR-5(프로그램만). 실화면 1024~1600 · 390 웹뷰 넘침 0 · axe 새 카드 0 · 실패 · 빈 · 비소유자 · 만료 세션
- **2026-11-06**: 단계 B 확인 2회차 — 로딩 상태 실화면 · 레이어 훅 사후 실행 다시(첫 보고는 검사 없이 통과)
- **2026-11-06**: 신규(to-do)
