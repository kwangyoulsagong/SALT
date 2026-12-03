---
id: FE-REQ-022
feature: F003
area: fe
kind: UI
title: "투자 > 밸류에이션 밴드 적립 `/plan` UI 정의 — 한 숫자 · 밴드 표 · 성적과 빗나간 때"
priority: high
labels: [UI 정의, 투자, fe, ui, fsd, plan, render-gate, a11y]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

투자 zone `/plan`(머리 메뉴 "적립")의 밸류에이션 밴드 적립 화면 배치를 정의한다. 셸 홈 투자 카드 한 줄이 이 화면으로 들어온다.

화면에는 숫자 하나가 먼저 온다 — "이번 주 BTC에 375,000원". 나머지는 근거(지표 값 · 밴드 표 · 과거 성적 · 빗나간 때)이고, 성적이 없어 관문이 꺼져 있으면 배수 카드 대신 회색 박스를 보인다. 점수 · 등급 · 평가 문구 · 매도 지시는 어디에도 없다.

## Layout Explanation

### 화면 구성

| 영역 | 내용 |
|---|---|
| 총액 | 이번 주 적립 총액 큰 숫자 |
| 자산별 카드 | 자산(BTC · 코스피)별 기본액 × 배수 = 금액, 근거, 과거 성적 · 빗나간 때 두 칸 격자 |
| 사실 줄 | 김프 게이지(프리미엄 % + 원화 비용) · 연속 주차 · 누적액 |
| 밴드 표 | 밴드 × 배수 × 지금 위치 |
| 이번 달 합계 | 실행액 · 계획 대비 % · 남은 일수 · 진행 막대 |
| 완료 체크 | 이번 주 적립 완료 폼 |
| 월 적립액 설정 | 월 적립액 한 칸 |

- 홈(셸) 투자 카드는 총액 + 자산별 한 줄만 보인다(FR-3) — 밴드 카드는 홈에 없다(FR-14).
- 밴드 표는 데이터가 없어도 즉시 그려지고, 금액 자리만 스켈레톤이다.

### 총액 (FR-1 · FR-2 · FR-4 · FR-70)

| 대상 | 표시 |
|---|---|
| 크기 | 화면에서 **가장 크게**. 자산별 분해는 그다음 |
| 금액 단위 | 1,000원 단위 — 서버가 반올림한 값 그대로 |
| 문구 예 | `이번 주 적립 475,000원` |

### 자산별 카드 (FR-10 · FR-11 · FR-15 · FR-20 · FR-22)

| 대상 | 표시 |
|---|---|
| 금액 줄 | `BTC — 기본 125,000원 × 3.0배 = 375,000원` 꼴. 관문이 꺼져 있어도 기본액 줄은 그대로 |
| 근거 한 줄 | 지표 값 + 밴드명 + 과거 맥락(코드 + 수치 조립) — 예: `MVRV Z −0.3 → 극단 저평가 밴드` |
| 관문 꺼짐(`renderable: false`) | 배수 카드 대신 **회색 박스** + 사유 + `이것은 정상 동작입니다` + "밴드 조정 없음" 안내 |
| 관문 꺼짐일 때 밴드 | "금액에 쓰지 않았어요" |
| 0x 구간(`Z ≥ 7`) | `이번 주 신규 적립 계획 없음` + 밴드 설명까지. 매도 지시 문구 0건(FR-64) |
| 국내 주식 | 밴드 적립 대상이 아니라는 안내 없음 — 자산은 BTC · 코스피(머리 블록 기준) |

### 밴드 표 (FR-22 · FR-23 · FR-24 · FR-71 · FR-72)

| 대상 | 표시 |
|---|---|
| 항상 보임 | 밴드 × 배수 · 지금 위치 줄 강조 |
| 지금 밴드 | 면 + `지금` 글자 — 색만으로 구분하지 않는다(밴드명 텍스트 동시 표기) |
| 캡션 | 표 제목(캡션)을 둔다 |

### 과거 성적 · 빗나간 때 (FR-30 · FR-32 · FR-34)

| 대상 | 표시 |
|---|---|
| 배치 | 자산 카드 안 두 칸 격자 — 늘 보인다(링크 · 펼침 없음) |
| 과거 성적 | 밴드 적립 vs 정액 — 52주 · 90% 구간 · 해마다 |
| 빗나간 때 | 예측이 뽑은 사례 — 날짜 · 밴드 · 52주 결과 |
| 시각 비중 | 성적과 빗나간 때가 같은 무게. 성공만 보이지 않는다 |

### 사실 줄 — 김프 · 연속 주차 (FR-40 ~ FR-44 · FR-45 · FR-52 · FR-53 · FR-54 · FR-74)

| 대상 | 표시 |
|---|---|
| 김프 | 프리미엄 % + 이번 주 적립액 중 프리미엄 비용(원화). 단계는 서버(`low` · `normal` · `high` — `≥ +3%` 고비용, `≤ −2%` 저비용) |
| 김프 문구 | 사실 서술 — `원화 매수 비용이 평소보다 높습니다` 꼴. 지시형 · 차익거래 안내 0건 |
| 김프 없음(`kimchiPremium: null`) | 게이지 칸만 숨기고 적립 숫자는 그대로 |
| 맥락 문장 | 리테일 심리 배로미터라는 맥락 문장을 곁들인다 |
| 연속 주차 | `12주 연속 적립 중 · 누적 4,120,000원 · 12주 중 1주 미실행` — 비난 없이 사실만, 점수 · 등급 · 벌점 · 이모지 0건 |
| 부호 | 프리미엄 · 손익 부호는 색 + `+`/`−` 글자 |

### 이번 달 적립 합계 (FR-80 ~ FR-86)

| 대상 | 표시 |
|---|---|
| 큰 숫자 | 이번 달 실행액(`executedKrw`) |
| 보조 줄 | `계획 2,000,000원 중 95% · 4일 남음` 꼴 — 기준 이름은 "계획"(목표 카드와 헷갈리지 않게, FR-82) |
| 진행 막대 | 계획이 0 이거나 비율이 없으면 막대 없이 합계만 |
| 설정 전 | 블록 대신 "적립 계획 설정" 안내 + 월 적립액 설정 칸. 왼쪽 제목 · 본문 · 설정 폼, 오른쪽 회색 "예시" 계획 한 패널 |
| 이번 달 적립 0 | `이번 달 적립 0원` + 계획 대비 0% — 비난 없이 |
| 합계 실패 | 합계 블록만 오류 상태. 나머지(금액 · 설정)는 그대로 |
| 문구 | 달성 · 미달성 평가(칭찬 · 경고) 0건 — 사실만 |
| 숫자 | 전부 서버 값 — 합산 · 비율 · 남은 일수를 화면이 계산하지 않는다(FR-81) |

### 완료 체크 (FR-50 · FR-51 · FR-55)

| 대상 | 표시 |
|---|---|
| 버튼 | `이번 주 적립 완료` — 자산별 금액을 확인하고 체크 |
| 금액 | 자산별 실제 금액을 고칠 수 있고 기본값은 계획액 |
| 체크 상태 | 사용자가 누른 수동 체크뿐 — 자동 매칭 표시 0건 |

### 월 적립액 설정 (FR-60 · FR-61 · FR-65)

| 대상 | 표시 |
|---|---|
| 입력 | **월 적립액 한 칸**. 배수 · 임계값 입력 칸 0개 |
| 밴드 표 | 읽기 전용. 서버 사유(`readOnlyReason`)를 한 줄로 — `과거 적중률이 이 기본 밴드로 계산되어 바꿀 수 없습니다` 꼴 |
| 환산 문구 | `주간 기본액 300,000원으로 자동 환산됩니다` — 숫자는 서버 값 |
| 저장 뒤 | 다음 계획부터 반영된다는 안내. 첫 저장은 이번 주 계획이 바로 나온다 |
| 입력 오류 | 서버 422(`PLAN_BASE_AMOUNT_INVALID`)의 `min` · `max` · `unitKrw` 로 필드 아래에 — 하한 · 상한 숫자를 화면에 박지 않는다 |

### 상태

| 상태 | 표시 |
|---|---|
| Loading | 금액 자리 스켈레톤. 밴드 표는 즉시 |
| Empty (설정 없음) | "월 얼마씩 넣을 계획인가요?" — 월 적립액 설정 칸 |
| Error (지표 없음) | 기본액 + `밴드 조정 없음` |
| Blocked (성적 없음) | 회색 박스 + 사유 + `이것은 정상 동작입니다` |
| Optimistic | 적립 완료 체크만 낙관적 갱신 |

### 하지 않는 것

- 매도 지시 · 김프 차익거래 안내 · 점수 · 등급 · 벌점 · 이모지 평가 · 비난 문구.
- 설정 화면 그룹 · 온보딩 3단계 · 목표 화면 상단 합계는 만들지 않는다(월 적립액 칸과 이번 달 합계는 `/plan` 안에).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: 슬라이스는 `entities/plan`(조회 · 표시 — `WeeklyPlanCard` · `BandGauge` · `BandTable` · `AccumulationStreak` · `PlanReasonRow` · `MonthlyAccumulationSummary`) · `features/complete-weekly-plan` · `features/edit-plan-settings`(월 적립액 편집만) · 위젯 `weekly-plan` · 페이지 `plan`. `entities/indicator`(`IndicatorTrackRecord` · `IndicatorStaleBadge`) · `fx`(`KimchiPremiumGauge`)는 만들지 않는다(서버가 한 응답으로 준다). 데이터는 클라이언트 잎(React Query, 토큰은 쿠키) · 블록 실패 격리(월 합계 · 설정 실패가 금액을 막지 않는다). 완료 체크는 서버 주 단위 멱등 + 겹쳐 누름 ref 막기(`Idempotency-Key` 대신, FR-32)
  - 구현(접근성): 큰 금액에 `aria-label`(`이번 주 적립 사십칠만 오천원`, FR-4 · FR-70) · `BandGauge` 색 + 밴드명 텍스트(FR-71) · 밴드 표는 `<table>` + `<caption>`(FR-72) · 진행 막대 `role="progressbar"` + `aria-valuenow` + 금액 `aria-label`(FR-86) · 늦게 오는 블록 `aria-busy`(FR-75)
  - 구현(코드 위치, `packages/domain-invest/src/`): FR-1 · 2 · 4 · 70 `entities/plan/ui/PlanTotal.tsx:21` · FR-10 · 11 · 13 · 15 `entities/plan/ui/PlanAssetCard.tsx:42 · 57` · `entities/plan/model/messages.ts:95` · FR-22 · 23 · 72 `entities/plan/ui/BandTable.tsx:21-22` · FR-40~44 `entities/plan/ui/PlanFacts.tsx:12` · FR-45 `messages.ts:116` · FR-52 `StreakLine`(`PlanFacts.tsx:30`) · FR-60 · 61 · 65 `features/edit-plan-settings/ui/PlanSettingsForm.tsx:30`(한도 · 단위는 응답 `limits`) · FR-64 `messages.ts:35` · FR-74 `entities/plan/lib/format.ts:14-21` · FR-75 `widgets/weekly-plan/ui/WeeklyPlanBoard.tsx:41` · FR-80~86 `PlanFacts.tsx:41-56` · 설정 전 빈 상태 `WeeklyPlanBoard.tsx:64` · 합계 실패 격리 `WeeklyPlanBoard.tsx:98-101`
  - 구현(게이트): FR-13 우회 prop 0건 · FR-14 홈 줄은 금액만(밴드 카드가 홈에 없다) · FR-20 코드 + 수치 조립
  - 확인(2026-11-19 FR 대조, `WEB-perf-req-close-slice.md`): 충족 FR-1 · 2 · 3 · 4 · 10 · 11 · 13 · 14 · 15 · 20 · 22 · 23 · 24 · 30 · 32 · 34 · 40~45 · 50 · 52~55 · 60 · 61 · 64 · 65 · 70 · 71 · 72 · 74 · 75 · 80~86. 미충족 — 없음. 성능은 `FE-REQ-025` 정리(CLS 0.0006 · LCP 404~660ms · 라우트 전용 JS 11.5 kB). 판정 done
  - 대체: FR-12 · 33 · 73(실패 이력 링크 · `<details>`) → 성적 · 빗나간 때를 카드 안 두 칸 격자에 늘 보임(`PlanAssetCard.tsx:72 · 111`, s3 판단 3). FR-21(`narrative` LLM 문장) → LLM 0. FR-25 · 26 · 27(Puell · `staleDays >= 3` 배지 · 지표 전체 실패) → Puell · `staleDays` 없음, `fallback` · `band_pending` 문구. FR-31(MVRV Z 바닥 4/4 · 2025-10 톱 미검출) → v1 시드 안 씀. FR-51 → 2026-09-21 개정(수동 체크뿐)
  - 은퇴: FR-62(온보딩 3단계 월 적립액) · FR-63(`excluded[]` 국내주식 제외 안내)는 온보딩 은퇴 · `excluded` 폐기(머리 블록). FR-62 온보딩 3단계는 한때 "첫 목표"(목표 추가, `d6342a1` 2026-09-30)로 바뀌어 있었다
  - 미충족(당시): FR-16 게이트 차단 이벤트(관측성 — 보낼 곳이 없다, 배포 환경 확정 시 · `FE-REQ-023` FR-16 → `OPS-001`) · zod 런타임 파싱(FR-2 — BFF 가 fail-closed 로 모양을 지킨다, 앱 착수 때 다시 본다)
  - 배경: v1 화면 구조(홈 ② 블록 · 적립 상세 push · 목표 화면 상단 이번 달 합계 · 설정 화면 적립 설정 그룹 · 온보딩 3단계)는 v2 순서 3 에서 `/plan` 한 화면으로 바뀌었다. 자산 BTC · 코스피(Puell · CAPE · `excluded` 폐기). 짝 `FE-REQ-023`(FUNC) · `024`(API) · `025`(PERF) · 선행 `FE-REQ-009`(FSD) · `BFF-REQ-020`(계약) · 규칙 `a11y-policy.md` · `i18n-policy.md`
  - 열린 질문(당시): 적립 상세를 자산 탭 안에 둘지 홈 push 할지(기본안 홈 블록 → push) · 밴드 표가 정적이라면 서버 `bandConfig` 를 받아야 해 완전히 정적이 아님(2026-09-21: 밴드가 전역 읽기 전용 프리셋이 되어 사용자별 차이 없음) · 온보딩 저장 전 환산 미리보기(서버 미리보기 API 필요, 기본안 저장 후 응답 값) · 목표 화면 `pages/goals` 소유가 F000 인지 F006 인지 · `Z ≥ 7` 0x 가 길게 이어질 때 무엇을 보여줄지
  - 수용 기준(당시): 375px 에서 body 가로 스크롤 0 · 설정에 배수 · 임계값 입력 칸 0개 · 422 오류가 서버 `min` · `max` 로 필드 아래 표시 · 합계 실패 시 목표 카드 유지 · `Z ≥ 7` 매도 지시 문구 0건
  - 구현(FR 범위 펼침·필드): FR-40~44 중 FR-41 `level` 3단계 · FR-42 사실 서술 · FR-43 차익거래 안내 0건 · FR-44 `kimchiPremium: null`. FR-80~86 중 FR-83 `plannedKrw` 0 · `progressPct: null` 이면 막대 없이 합계만, 설정 전(`configured: false`)이면 블록 대신 설정 링크 · FR-84 합계 실패(`status: 'unavailable'`)여도 카드 렌더 · FR-85 평가 문구 0건 · 보조 줄 `plannedKrw` 대비 `progressPct` · `daysLeft` · 막대는 `ProgressBar`(`WeeklyPlanBoard.tsx:98-101`). 근거 줄 `reasonCode` + `reasonParams` i18n 조립 · 실패 이력 `hits` · `misses` · `trackRecordId` 링크 · `secondaryIndicators`(Puell) · 지연 배지 `지표 N일 지연` · 지표 연도 2011 · 2015 · 2018 · 2022 · 한도 숫자 예 100 · 200 · 500 · 900 는 예시 금액 · 슬라이스 `home` · `assets` · `goals` · `home-briefing` · `pages` · `widgets` · `features` · `entities` · `indicator`
  - 구현(v1 FR): FR-26 `staleDays >= 3` 배지 + 중립 폴백 · FR-27 지표 전체 실패 · FR-33 `<details>` 기반 · FR-35 금액 고치기 · FR-73 아코디언 `<details>` · 완료 버튼 v1 이름 `[이번 주 적립 완료]` · 온보딩 저장 `PATCH /api/app/plan/settings`(B12) · v1 포함 슬라이스 `complete-weekly-plan` · `edit-plan-settings`
  - 배경(v1 화면 기본안 출처): `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`(B12 온보딩 · B20 이번 달 합계 · D9 월 적립액만 편집)
- **2026-11-20**: 설정 전 상태(FR-80~86 빈 상태)를 한 패널로(`feat/fe-req-048-home-card-preview`) — 왼쪽 제목 · 본문 · 설정 폼, 오른쪽 회색 "예시" 계획. 전에는 가운데 `EmptyState` 와 왼쪽 아래로 떨어진 폼. 사용자 "빈 화면 너무 비어 보임". 루트 `requirements/specs/in-progress/F000-home-dashboard-slice.md`
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 남은 FR 없음(관측 FR 은 `FE-REQ-023` FR-16 → `OPS-001`). in-progress → done
- **2026-11-19**: F003 v2 순서 3 구현(`feat/f003-v2-s3-plan-screen`) — 머리 블록(v2 차이). to-do → in-progress. 루트 `F003-v2-s3-plan-screen-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. FR-51(수동 체크만 — ADR-002 · B20), FR-60~62(월 적립액만 편집 · 밴드 읽기 전용 · 온보딩 같은 API — D9 · B12) 개정. FR-65, H절 FR-80~86(이번 달 적립 합계 — B20) 추가
