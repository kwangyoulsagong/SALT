---
id: FE-REQ-050
feature: F011
area: frontend
kind: UI
title: "투자 > 국내 주식 탭 > 요약 띠 UI 정의 — 코인과 같게 대표 지수 · 작은 칸 9 · 오늘의 시장"
priority: high
labels: [UI 정의, 투자, 국내 주식]
created: 2026-10-30
revised: 2026-12-03
status: done (2026-11-02)
source: 사용자 스크린샷(국내 탭 코스피 · 코스닥 큰 상자 두 개) · "국내주식도 … 코인처럼 똑같이 해야하고"
---

## Summary

국내 주식 탭의 요약 띠 UI를 코인 탭과 같게 정의한다.

국내 탭은 코스피 · 코스닥 큰 상자 두 개(`KrIndexStrip` → `KrIndexSummary`, 각각 화면 절반 폭)였다. 이것을 지우고 코인 탭의 `MarketSummaryStrip`(대표 + 3×3 + 오늘의 시장)을 데이터만 바꿔 그대로 쓴다. "자산군은 데이터만 바꾼다"는 `market-board` 원칙을 요약 띠까지 넓힌 것이다.

---

## Layout Explanation

### 요약 띠

#### Layout

| Property | Value |
|---|---|
| Direction | Horizontal |
| 구성 | 대표 지수 → 작은 칸 3×3 → 오늘의 시장 상자 |
| 컴포넌트 | 코인 탭과 같은 `MarketSummaryStrip` (FR-1) |
| 항목 열 폭 | 200~280px — 화면 폭이 아니라 띠 안 남은 폭에 맞춰 줄인다 |
| 항목 열 사이 Gap | 8px |
| 패널 면 | `colors.desk.line` |

#### 작은 칸 (FR-2)

| 칸 | 링크 | 셰브론 |
|---|---|---|
| 종목 | `/investments/{코드}` | 있음 |
| 지수 | 없음 — 같은 모양, 호버 면 없음 | 없음 |

#### 등락 표기 (FR-3)

| 자산군 | 등락 기준 라벨 |
|---|---|
| 국내 | `전일 대비` |
| 코인 | `전일 대비` (당일 오전 9시 기준) |

- 금액 칸 설명 · 오늘의 시장 머리 · 막대 설명이 이 기준을 따른다.
- 선 이름은 `오늘 장중`, 지난 거래일이면 `10/31 장중`처럼 날짜를 붙인다.
- 변동률에도 부호를 붙인다. 금액이 말줄임 될 때도 변동률은 늘 보인다.

---

### 오늘의 시장 상자 (FR-4)

| Property | Value |
|---|---|
| 구성 | 상승 · 보합 · 하락 막대 → 다가오는 국내 일정 3건 |
| 일정 한 줄 | 날짜 · 종류 · D-day |
| 일정 줄 높이 | 뉴스 행과 같음 |
| 종류 이름 | `EVENT_KIND_LABELS` |
| D-day | 서버 값 그대로 |
| 일정 0건 | 일정 자리를 숨긴다 |

#### 좁은 데스크톱 (FR-9)

| 폭 | 표시 |
|---|---|
| 1379px 이하 | 상자를 숨기지 않고, 띠 안의 항목 열을 가로로 밀어 상자 자리를 남긴다 |

---

### 머리 띠 (FR-5)

국내 탭에도 투자 화면 머리 띠(`judgment-overview`)를 둔다. 국내 · 코인 모두 같은 두 칸이다.

| 칸 | 국내 탭 표시 |
|---|---|
| 위험 | 보유 전체(코인 + 국내) 기준이라 코인 탭과 같다. BTC 동조 줄만 뺀다 |
| 판정 성적 | `kr_stock.` 그룹만 |

---

### 상태 (FR-6)

| 상태 | 표시 |
|---|---|
| 불러오는 중 | 코인 띠와 같은 뼈대로 자리를 고정한다 |
| 실패 · 503 · 404 · `disabled` · `unavailable` | 띠를 그리지 않는다(코인 FR-8 과 같다) |

---

### 지운 것 (FR-7 · FR-8)

| 대상 | 이유 |
|---|---|
| 코스피 · 코스닥 큰 상자(`KrIndexSummary` · `KrIndexStrip`) | 지수는 대표 · 작은 칸으로 들어간다 |
| 띠 아래 "다가오는 일정" 한 줄(`FE-REQ-046` FR-5) | 띠 안 상자와 같은 3건이라 같은 숫자를 두 번 보이게 된다(`screen-desktop.md` §5) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 코인의 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
  - 이전: 코인 등락 라벨 "24시간"
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — 요약 띠 패널의 옅은 면 값을 토큰(`colors.desk.line`)으로. 값 같음
- **2026-11-17**: F017 v4 순서 6 — 화면 정리(`feat/f017-v4-s6-screen-cleanup`, 파일만 걸침). 요약 띠 국내 · 코인이 같은 두 칸(위험 · 판정 성적)이 됐다. 목표 비중 칸 삭제로 국내 전용 두 칸 스타일(`stripTwo`)이 하나로
  - 이전: 머리 띠에 목표 비중 칸이 있었다. 목표 비중은 BTC · ETH 값뿐이라 국내 탭엔 칸을 숨기고 두 칸을 같은 폭으로 뒀다(코인 숫자를 국내 탭에 두지 않는다)
- **2026-11-09**: 요약 띠 — 화면 폭(1379) 대신 칸 폭으로 항목 열을 줄인다 · 열 200~280 · 틈 8 · 변동률에도 부호
  - 사유: 레일 72 뒤 1440 에서 끝 열이 상자 밑에 잘림(사용자 2026-11-09). 금액 말줄임 때 색만 남았다
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`) — 파일만 걸침. `packages/domain-invest/src/widgets/judgment-overview/ui/JudgmentOverview.tsx`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- **2026-11-02**: MONEY-F1(`FE-REQ-053`)에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`) · 시세 타일 등락 — 금액만 말줄임, 변동률은 늘 보임(`a55d8ca4`). 파일 9개(경로 이동 내용 무변경 4 · 수정 5 · 추가 0 · 삭제 0)
- **2026-11-02**: FR-2 의 환율 칸은 없다 — 원/달러를 범위에서 뺐다(`SRV-REQ-042` FR-3, 실전 키 안 씀)
- **2026-11-02**: `d57f10fb` fix(fe): FR-9 추가 — 1379px 이하 상자 유지 · 항목 열 가로 밀기
  - 사유: 1379px 이하에서 상자를 숨기던 규칙(`FE-REQ-037` FR-7) 때문에 일정 줄 제거 뒤 1280 폭에서 국내 일정이 사라졌고, 페이지가 넘쳤다
- **2026-11-02**: 구현 · done(`feat/kr-market-summary` `8beed38a`). FR-8(일정 줄 제거) 추가 — `FE-REQ-046` FR-5 정정과 짝
  - 확인: `salt-microFe/requirements/reports/checklists/FE-REQ-050.md`(실화면 3000 · 1600 폭)
  - 구현: 국내 요약은 `GET /api/app/market/kr/summary`(`BFF-REQ-044`). 두 조회 훅을 늘 부르고 `assetClass` 로 한쪽만 켠다(훅 순서 고정). 보드는 자산군 문자열만 넘긴다(엔티티 barrel 을 값으로 끌어오지 않게)
  - 구현: 등락 기준은 `changeBasis: prev_close` · D-day 는 `daysUntil` · 종류 이름은 `@repo/core` `EVENT_KIND_LABELS` · 위험 칸 범위는 서버 `RISK_ASSET_TYPES` · 지수 칸은 `span`, 호버는 `a&:hover`
  - 구현: 쓰지 않게 된 `useKrIndices` · `KrScheduleStrip` · `KrScheduleLine` · `useKrSchedule` 삭제, 날짜 모양은 `formatKrScheduleDate` 로 옮김. 주인 REQ `FE-REQ-041` FR-31 Changelog
- **2026-10-30**: 신규(to-do)
