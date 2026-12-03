---
id: FE-REQ-046
feature: F008
area: frontend
kind: UI
title: "투자 > 국내 주요 사건 카드 · 일정 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

국내 상세에 주요 사건 카드(`FE-REQ-038` FR-13)를 붙이고, 국내 탭의 다가오는 일정을 오늘의 시장 상자 안에 보여 주는 화면을 정의한다.

주요 사건 카드는 코인 상세에만 있었고, 국내 상세에도 같은 카드를 둔다. 진입점은 `/investments` 이며 홈에 달지 않는다. 일정 3건은 국내 요약 띠의 오늘의 시장 상자 안에 있다(`FE-REQ-050` FR-4 · FR-8).

---

## Layout Explanation

### 국내 상세 주요 사건 카드

#### 위치 · 노출 (FR-1)

| Property | Value |
|---|---|
| 위치 | 국내 판단 카드 아래 |
| 노출 | 소유자만. 404 면 카드 자체를 그리지 않는다(코인과 같다) |

#### 묶음 · 칩 (FR-2)

| Property | Value |
|---|---|
| 묶음 순서 | **이 종목 일정**(`scope=symbol`) → **시장 일정**(`scope=market`) |
| 묶음 제목 | 두 묶음이 다 있을 때만 |
| 지역 칩(국내 · 미국) | 국내 · 미국이 섞일 때만. 이름은 지역 말을 뺀 짧은 이름(예 `미국 · 고용보고서`) |
| 종류 이름 | `EVENT_KIND_LABELS` 한 벌 — 카드와 일정 줄이 같이 쓴다 |

#### 실적 공시 줄 (FR-3)

| Property | Value |
|---|---|
| 위치 | '이 종목 일정' 맨 앞 |
| 왼쪽 | `예상`(확정이면 D-day) |
| 가운데 | `실적 공시` |
| 오른쪽 | `1.23 ~ 2.1 · 확정 아님`(확정이면 날짜 · 시각, 시각을 모르면 날짜만) |
| 예상 창 문구 | 확정 IR 일정이 없고 `expectedWindow` 가 있으면 `MM.DD ~ MM.DD 사이 공시 예상 · 과거 N회 기준 · 확정 아님`. 한 날짜로 그리지 않는다 |
| 지역 칩 | 줄에 두지 않는다 |
| 막힘 | 사유 한 줄 |

#### 실적 공시 펼침 (FR-3)

| 대상 | 내용 |
|---|---|
| 확정 | 출처 한 줄 |
| 예상 | 과거 공시일 N회 기준 · 그 전 공시로만 잡은 기간에 든 수 / 판정 수 · 비교 기준 법정 기한 · 기간을 벗어난 결산(`2024년 4분기 — 실제 …`, 없으면 `지난 N번은 모두 기간 안`) |
| 공시 뒤 반응 | `ReactionDetail` — `공시일 전날 종가에서 잰 움직임` |

#### 과거 반응 상세 (FR-4)

| Property | Value |
|---|---|
| 내용 | 분포 · 평소 대비 · 빗나간 때 |
| 막힘 | 사유 한 줄 |

### 국내 탭 다가오는 일정 (FR-5)

| Property | Value |
|---|---|
| 위치 | 국내 요약 띠의 오늘의 시장 상자 안 |
| 내용 | 가장 가까운 3건(날짜 · 종류 · D-day) |
| 대상 | 국내 탭이 열린 사용자(국내 탭은 소유자에게만 보인다) |
| 0건 · 503 | 숨긴다(빈 줄 · 여백 0) |
| 별도 줄 | 두지 않는다 — 같은 숫자 두 번이 된다 |

### 로딩 (FR-7)

| Property | Value |
|---|---|
| 모양 | 자리 고정 스켈레톤(가격 깜빡임 · 레이아웃 이동 없음) |
| 움직임 줄임 | reduced-motion 이면 정지 |

### 하지 않는 것

- 보일 종류 · 기간은 서버가 정한다(`FEATURE-006` FR-65 의 "주요 일정은 소스가 생길 때까지 두지 않는다"를 국내 탭에 한해 닫는다, FR-6). 프론트 상수 0.
- 홈에 일정을 두지 않는다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: 카드 `entities/coach/ui/EventsCard.tsx`(`FE-REQ-038` FR-13, 코인 상세 `widgets/symbol-analysis`) · 국내 상세 `pages/investment-detail/ui/KrStockDetailBody.tsx` · 국내 상세 `KrEvents`(줄 다섯 스켈레톤) · 종류 이름 `@repo/core/coach` `EVENT_KIND_LABELS`(`shared/i18n` 이 아니다 — 엔티티끼리 import 할 수 없고 `shared` 는 도메인 문구를 두지 않는다, `shared/i18n/messages.ts` 머리) · 예상 창 문구 `entities/coach/model/eventMessages.ts` `earnings` · 실적 공시 한 줄 `EventsCard` + `EarningsDetail` 펼침 · 일정 날짜 모양 `entities/market/lib/krScheduleDate.ts` `formatKrScheduleDate` · `KrScheduleStrip` · `KrScheduleLine` · `useKrSchedule`(삭제됨)
  - 구현: 간격은 줄이 갖는다(숨으면 여백도 없다) — 2026-11-02 줄은 지웠다
  - 배경: 진입점은 `/investments`. 국내 탭 자체가 소유자에게만 보여(F011 재배포 약관 — 비소유자 실화면 탭 0) 화면상 일정도 소유자만 본다. 계약(서버 · BFF)은 공개라 탭이 열리면 그대로 보인다
  - 배경: 디자인은 착수 전에 기준 증권 앱 스타일을 실측해 맞춘다(일정 리스트 행 · D-day 칩 · 빈 상태). 문서 · 코드에 출처 이름 0건. 기준 화면 실측표(`FE-REQ-047` "정보 상자" · 본문 13/600 · 라벨 12/500)
  - 배경: 줄에 지역 칩을 두지 않는다 — 390 앱 웹뷰에서 이름 칸이 밀려 사라졌다(실화면). 지역 칩 이름은 실화면에서 "미국미국 고용보고서" 겹침을 보고 지역 말을 뺐다
  - 정정 2026-11-02: 종류 이름은 ~~`shared/i18n`~~ → `@repo/core/coach` `EVENT_KIND_LABELS` 한 벌. 국내 탭 일정 "띠(줄)"는 지웠다 — 같은 3건이 국내 요약 띠의 오늘의 시장 상자 안에 있다(`FE-REQ-050` FR-4 · FR-8). 제목의 "일정 띠"는 그 상자를 뜻한다
  - 구현 단계: 2026-11-02 1단계 FR-1 · 2 · 4 · 5 · 6 · 7 · 8, 2026-11-17 2단계 FR-3. 검증 `checklists/FE-REQ-046.md`
  - 확인: FR-8 테스트 — 국내 카드 렌더 · 404 숨김 · 예상 창 문구 · 띠 0건 숨김 · i18n 키 누락 0. 2026-11-17 FR-8 실화면(Playwright — 실데이터 응답 + `route` 상태 일곱)
- **2026-11-19**: `FE-REQ-049` 상세 재설계가 걸침 — 국내 주요 사건 카드가 "소식 · 일정" 탭으로(펼침 → 탭) · 면 `detailPanel`
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — **FR-3 구현** — 실적 공시 한 줄 · 펼침 3종 + 공시 뒤 반응 · 390 앱 웹뷰 이름 칸 사라짐 고침. FR-8 실화면
- **2026-11-04**: `EventsCard` 의 렌더 중 `new Date()` 에 `no-render-read` 예외 주석 — 사건은 소유자 전용 조회라 마운트 뒤 브라우저에서만 온다(서버 렌더에 없음, `DEV-001`)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 2개(경로 이동 내용 무변경 2 · 수정 0 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): FR-5 일정 줄(`KrScheduleStrip` · `KrScheduleLine` · `useKrSchedule`) 삭제 — 요약 띠 상자로 옮김. 날짜 모양은 `entities/market/lib/krScheduleDate.ts` `formatKrScheduleDate` 로
- **2026-11-02**: 1단계 구현 · in-progress. 국내 상세 `KrEvents`(판단 카드 아래, 404 · 로그인 전 숨김, 줄 다섯 칸 스켈레톤) · 국내 탭 `KrScheduleStrip`(높이 44 고정 자리). 실화면 3000: 일정 줄 글꼴이 명조로 떨어진 것을 고침(본문 글꼴 지정) — 위 지수 타일의 같은 증상은 ~~기존 화면이라 손대지 않았다~~ 사용자 "남은것 ㄱㄱ" 뒤 같은 날 고침(`KrIndexSummary` 글꼴)
- **2026-10-30**: 신규(to-do)
