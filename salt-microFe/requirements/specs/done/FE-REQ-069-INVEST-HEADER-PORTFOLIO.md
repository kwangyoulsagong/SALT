---
id: FE-REQ-069
feature: F015
area: frontend
kind: UI
title: "투자 > 머리 메뉴 · 왼쪽 레일 · 포트폴리오 페이지 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-10
revised: 2026-12-03
source: 사용자 2026-11-10 — "헤더바 좌측은 유지이고 헤더에는 투자 관련 메뉴들만 위로" · "검색은 투자에서만" · "국내 주식 코인 주식을 헤더로" · "내 리포트 포트폴리오 헤더에" · "증권사는 대부분 포트폴리오는 따로" · "주식 코인은 다르니까 탭이 다른 거 맞고". 리서치 `requirements/reports/research/2026-11-10-invest-header-portfolio.md`
---

## Summary

도메인 이동은 왼쪽 레일, 머리는 그 도메인의 메뉴 자리로 정한다. 투자 zone 만 머리를 채운다.

보유는 코치 리포트에서 떼어 `/portfolio` 페이지로 둔다. 코인 · 주식 구분은 머리 메뉴와 주소(`?asset=`)가 정한다.

---

## Layout Explanation

### 왼쪽 레일 · 하단 탭 (FR-1)

| Property | Value |
|---|---|
| 1024 이상 | 왼쪽 레일 72px — 홈 · 저축 · 가계부 · 투자(`FE-REQ-054` FR-1 값 그대로) |
| 768~1023 | 하단 탭 |
| 390 앱 웹뷰 | 머리 · 레일 숨김 |

### 머리 (FR-1 · FR-3)

| 영역 | 투자 zone | 다른 zone |
|---|---|---|
| 로고 | 표시 | 표시 |
| 메뉴 | 투자 메뉴(아래) | 없음 |
| 검색칸 | 표시 | 없음 |
| 계정 | 표시 | 표시 |

- 높이 52px. 메뉴 · 검색칸은 768 이상에서 보인다.
- `/` 단축키는 투자 zone 에서만 동작한다.

### 투자 메뉴 (FR-2)

| 메뉴 | 주소 | 비고 |
|---|---|---|
| 코인 | `/investments` | |
| 주식 | `/investments?asset=kr_stock` | 국내 주식 |
| 포트폴리오 | `/portfolio` | |
| 리포트 | `/coach/report` | |
| 코치 설정 | `/coach/settings` | |

- 링크 모양은 `FE-REQ-067` FR-1 값(14/600 · 36px · 진하기로만 선택).
- 선택 판정: 종목 상세 `/investments/[종목]`은 국내 코드면 주식, 아니면 코인. `/coach/signals/*`는 리포트.

### 투자 화면 본문 (FR-5)

| 대상 | 표시 |
|---|---|
| 본문 코인 / 국내 탭 | 없음(머리 메뉴로 옮김) |
| `내 코치 리포트 ›` 링크 | 없음(머리 메뉴로 옮김) |
| 자산군 | 주소 `?asset=` 가 정한다. 머리 링크 · 새로고침 · 뒤로가기가 같은 값 |
| 비소유자가 `?asset=kr_stock` 으로 열면 | 코인으로 보인다 |

### 포트폴리오 페이지 (FR-4)

| 페이지 | 내용 |
|---|---|
| `/portfolio` | 내 보유(매입가 숨김 표시 그대로) |
| `/coach/report` | 위험 예산 · 성적 · 추천 · 미러 · 월 리뷰. 보유 칸 없음 |

- 코치 설정의 매입가 숨김 토글 문구는 `포트폴리오`.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 본문은 지금 기준만 적었다(당시의 비교 · 확인 표는 아래 항목)
  - 구현: `@repo/core/navigation` `INVEST_MENU` · `activeInvestMenu`(경계 표 13) · `InvestHeaderNav`. 레지스트리 투자 zone 경로에 `/portfolio` 추가. 계약 변경 없음(BFF · 서버 무변경)
  - 확인: 1024 · 1280 · 1440 · 1600 × zone 넷 넘침 0 · 머리 · 레일 axe 0 · 키보드 메뉴 · 390 웹뷰 숨김 · zone 전환(레일 링크) prerender 적중 9/10 · 퇴행 0. 검증 `reports/checklists/FE-REQ-069.md`
- **2026-11-19**: F003 v2 순서 3(`feat/f003-v2-s3-plan-screen`, 루트 `F003-v2-s3-plan-screen-slice.md`)이 파일을 걸침 — 투자 머리 메뉴 `적립`(포트폴리오 다음) · `/plan` 판정. FR 은 그대로
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 파일을 걸침 — 포트폴리오 · 거래 기록 · 적립 페이지 틀을 `PageFrame` 으로(가운데 1536 → 가득 찬 폭) + 투자 오른쪽 사이드
- **2026-11-18**: F006 포지션 1단계 짝(`feat/f006-position-overview`) — `/portfolio` 본문 맨 위에 포지션(`widgets/position-overview`, `next/dynamic`). 내 보유 · 매입가 숨김은 그대로. 첫 로드 149 kB. 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침. `AppShell` 머리 `headerEnd` 에 벨 + 프로필. 메뉴 · 검색칸 무변경. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-18**: F006 코치 대화 1단계가 머리 파일에 더해졌다(대화 경로 · 메뉴 한 줄 · 엔드포인트 등). 범위 · 계약 변경 0. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-11-10**: in-progress → done — `f193c6aa`(레일 · 머리 메뉴 자리 · 검색칸 투자만 · 메뉴 판정) · `29b9a212`(투자 메뉴 · 포트폴리오 · 자산군은 주소) · 번들 `c914fe2e`(뉴스 모달 늦게 싣기 — `FE-REQ-065`)
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 파일을 걸침 — FR 은 그대로
  - `salt-microFe/packages/domain-invest/src/pages/investments/ui/InvestHeaderNav.tsx` — `국내 소유자 전용` 주석 정정
  - `salt-microFe/packages/domain-invest/src/pages/portfolio/ui/PortfolioBody.tsx` — 사람 · AI 칸 유리막(`SignInRequired`)
- **2026-11-10**: 신규 · in-progress — 리서치 · 결정(레일 복원 · 투자 메뉴 다섯 · 검색은 투자만 · 포트폴리오 분리). `FE-REQ-067` D1(안 B, 도메인 레일을 머리로)을 되돌린다 — 참고 증권 웹 둘 다 보유를 최상위 메뉴로 따로 둔다(리서치 §2 · §3)
