---
id: FE-REQ-055
feature: F015
area: frontend
kind: UI
title: "셸 > 홈 요약 카드 · 온보딩 · 내 데이터 · 알림 설정 UI 정의"
priority: high
labels: [UI 정의, 셸]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-home-onboarding.md
---

## Summary

셸의 홈 요약 카드, 도메인 선택 온보딩, 내 데이터 · 알림 설정 · 개인정보 패널의 화면을 정의한다.

셸은 도메인 코드를 모른다. 홈은 `HomeSummaryCard[]` 를 그리는 화면이고, 온보딩은 "무엇을 관리하고 싶나"를 고르는 3단계다. 설정 패널(`/settings`)은 알림 · 홈 배치 · 내 데이터 · 저장하는 것 · AI 로 가는 것을 담는다.

---

## Layout Explanation

### 홈 요약 카드

#### 카드 (FR-1)

| Property | Value |
|---|---|
| 타입 | `packages/core` `HomeSummaryCard` — 카드 컴포넌트 하나 |
| 값 | 서버 문자열 그대로(프론트 계산 0) |
| 값 아래 한 줄 | `note` |
| 링크 | `ZoneLink` |

#### 목록 (FR-2)

| Property | Value |
|---|---|
| 기본 순서 | 저축 → 가계부 → 투자 → 팁 |
| 순서 · 숨김 | BFF `order` · `hidden` 그대로. 편집은 셸 `/settings` 패널(홈은 읽기 전용) |
| 실패 | 실패한 카드만 `degraded` |

#### 데스크톱 배치 (FR-3)

| Property | Value |
|---|---|
| 기준 | `FE-REQ-048`(홈 데스크톱) 배치를 카드 계약 위로 읽는다 |
| 요약 타일 값 | 카드 `primary` / `secondary` |

### 온보딩 (FR-4)

| 단계 | 내용 |
|---|---|
| 1 | 도메인 선택(모으기 · 쓰는 돈 · 투자) |
| 2 | 고른 도메인 첫 입력 하나 — 해당 zone 화면으로 이동(`CrossZoneLink` + 돌아오기) |
| 3 | 끝 |

- 투자를 고르지 않으면 투자 질문은 0이다.

### 설정 패널 (`/settings`)

#### 내 데이터 (FR-5)

| 패널 | 내용 |
|---|---|
| 내보내기 | 누르면 zip 저장 — 요청 · 상태 단계는 없다 |
| 계정 삭제 | 비밀번호 다시 · 지워지는 범위 표시 · 지운 행 수(서버 `total`) · 지운 뒤 결과 한 줄 + 처음 화면으로 |

#### 알림 설정 (FR-6)

| Property | Value |
|---|---|
| 내용 | 도메인별 켬/끔, 기본 꺼짐 |
| 로그아웃 | 패널 없음 |

#### 개인정보 (FR-7)

| Property | Value |
|---|---|
| 패널 | `저장하는 것 · AI 로 가는 것` |
| 순서 | AI 칸 먼저. 서비스 순서는 BFF |
| 표시 | 등급 배지 · 항목 사이 쉼표 · 내용은 서버 표 주석 |

### 문구 (FR-8)

- "연결 · 연동" 0, 칭찬 · 재촉 0.

### 사용 계측 (FR-9)

| 항목 | 동작 |
|---|---|
| 기록하는 것 | 도메인 zone 문서를 연 것 · 홈 카드를 누른 것 |
| 조건 | 로그인일 때만 · 실패 무시(화면 영향 0) · 금액 · 화면 내용 0 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/specs` 템플릿 `requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: FR-1 `@repo/core/home`(BFF 정의와 글자 대조 테스트, 값 아래 한 줄 `note` — 매입가 숨김 문장) · 셸 `entities/home`(조회 + 카드 하나 표시, 레지스트리 추가) · 링크는 `ZoneLink`(레지스트리 판정)
  - 구현: FR-2 카드별 Suspense 대신 응답 하나 · 카드별 `degraded`(토큰이 `localStorage` 라 서버 렌더 불가 — `FE-REQ-013`). 순서 · 숨김 편집은 `features/arrange-home`(`fsd-widgets.md` 그대로)
  - 구현: FR-2 목표 목록은 저축 목록 화면(`/goals`)이 생길 때까지 홈에 남겼다(`FE-REQ-056`). FR-3 요약 타일 값은 카드 `primary/secondary` 에서
  - 구현: FR-4 `widgets/onboarding-flow` · `features/choose-domains`(초대 → 고르기 → 첫 기록 → 끝)
  - 구현: FR-5 `features/export-my-data` · `features/delete-account`(지운 뒤 세션 쿠키 지움)
  - 구현: FR-6 `entities/notification` · `features/toggle-alerts`
  - 구현: FR-7 `features/read-privacy`
  - 구현: FR-9 공용 `ZoneNavigation` 마운트 한 번(`visit`) · `HomeCards` → `countUsage`(`card_click`) · `keepalive`
  - 구현: 수용 기준 — 셸 코드에 `domain-*` import 0(lint · 훅) · 홈 카드 하나 강제 실패 시 나머지 표시 · 온보딩 경로 3종 · 계정 삭제 · 금지 문구 grep 0 · 저장하는 것 · AI 로 가는 것
  - 확인: 홈 카드 실패 — Playwright 로 투자 카드만 degraded: 투자 "지금은 불러오지 못했어요", 0원 표시 없음. 온보딩 실화면(모으기 · 쓰는 돈 · 투자 + 둘 고르기 — 각 첫 기록 화면 도착, 2026-11-06 S3a). 계정 삭제 실화면(내려받기 · 틀린 비밀번호 안내 · 지움 → 쿠키 0 · 처음 화면 · 390 · 1440, 2026-11-12 S3c). 개인정보 실화면(1440 · 390 웹뷰 넘침 0 · axe 0 · 콘솔 오류 0 · 로딩 · 실패, Playwright `route`, 2026-11-13 S3d) — 항목 사이 쉼표(설명 안 " · " 와 갈림, 결함 1). FR-9 실스택: 홈 카드 → `card_click` · 투자 zone 도착 → `visit` 각 +1(keepalive 가 zone 이동 뒤에도 도착)
  - 배경: FEATURE-015 대응 — FR-1 → FR-2, FR-2 → FR-2, FR-3 → FR-2, FR-4 → FR-1, FR-5 → FR-3, FR-6 → FR-4, FR-7 → FR-5, FR-8 → 정책, FR-9 → FR-6
  - 계약 영향: **BFF 홈 계약 변경** `BFF-REQ-046` — `FE-REQ-053` 커밋 2 와 같은 PR. 슬라이스 `requirements/specs/done/MONEY-F1-invest-zone-home-cards-slice.md`
  - 정정 2026-11-06: ~~FR-4 · 5 · 6 · 7 미착수 — 서버 identity(S3, `SRV-REQ-048`)~~ → FR-6 done(S2c) · FR-4 done(S3a) · FR-5 · 7 은 S3c. FR-5 에서 ~~요청 · 상태 ·~~ 단계는 없다(서버가 저장하지 않는다). FR-3 은 미착수였고 `FE-REQ-048`(to-do) 착수 때
- **2026-11-26**: 파일만 걸침 — 셸 홈 카드 슬라이스 파일 머리. 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F000-desktop-dashboard-slice.md`
- **2026-11-26**: S4a(2026-11-26) — 서비스 이름표 `portfolio` 두 곳(저장하는 것 "투자 적립" · 지워지는 것 "투자 적립 — 월 적립액 · 주마다 적립 계획 · 체크"). 모르는 키는 그리지 않아 빠지면 범위에서 조용히 사라진다. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-26**: 걸침 — `FE-REQ-062`(`feat/fe-req-062-interaction-motion`): 홈 카드 주인공 값이 바뀔 때 굴림(`RolledText` — 빈 카드 · 못 받은 카드는 글자 그대로)
- **2026-11-20**: 걸침 — `FE-REQ-076` 1단계(데스크톱 카드 판): 홈 요약 카드 표시만 바뀜(아이콘 판 · 알약 · 주인공 24) — BFF 값 · 링크 · 계측 그대로
- **2026-11-20**: `FE-REQ-072` 가 걸침(`feat/fe-req-072-mobile-screens`) — 홈 카드(`HomeSummaryCardView`)의 웹뷰 목록 행 분기를 뺐다 — 같은 카드 계약을 `/m/home` 이 행으로 그린다(`@repo/web-shared/layout/mobile/home`). 루트 `requirements/specs/done/F019-s2-mobile-screens-slice.md`
- **2026-11-20**: `FE-REQ-060` 4단계 앱 웹뷰(`feat/fe-req-060-s4-webview-mobile`, 루트 `requirements/specs/done/MONEY-webview-mobile-slice.md`) — 홈 카드(`HomeSummaryCardView`)가 앱 웹뷰에서 목록 행 — 값 · 문구 · `degraded` 는 BFF 계약 그대로, 미리보기 자리는 데스크톱 `display: contents`
- **2026-11-20**: `FE-REQ-048` FR-12 · 13 대시보드 홈(`feat/fe-req-048-home-card-preview`)이 이 REQ 파일을 걸침 — 홈 요약 카드에 미리보기 칸 · 빈 카드 예시 그림 · 카드 전체 첫 행동 링크(`action` · `href` 는 BFF). 계측 · 순서 · 숨김 그대로. 루트 `requirements/specs/in-progress/F000-home-dashboard-slice.md`
- **2026-11-20**: `FE-REQ-060` 3단계 금융 팁(`feat/fe-req-060-s3-tips`, 루트 `requirements/specs/in-progress/MONEY-desktop-tips-slice.md`) — 홈 카드 `NavChevron` · `ZoneLink` import 를 `@repo/web-shared/ui/frame` 으로(동작 변경 0)
- **2026-11-19**: `FE-REQ-048` 데스크톱 홈(`feat/fe-req-048-home-desktop`)이 이 REQ 파일을 걸침 — 홈 요약 카드 모양을 데스크톱 카드로(3D 아이콘 · 주인공 값 · 보조 한 줄) — 계약 · 계측 그대로
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침 — 셸 `entities/notification` 배럴에 알림 목록 · 행 · 시각을 더했다. 알림 설정(FR-6) 동작 무변경. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-13**: 서버 S3d(루트 `requirements/specs/done/MONEY-S3d-identity-classify-usage-slice.md`): FR-7 done · 새 FR-9 계측 done. `/settings` 번들 7.41 → 8.34 kB · `/home` 12.4 → 12.6 kB
- **2026-11-12**: 로그아웃 빨강 뺌 · lint `danger-only-irreversible`(빨강은 되돌릴 수 없는 일에만) — 같은 브랜치
- **2026-11-12**: S3c 확인 3회차 — 지워지는 범위를 BFF 가 준다(`GET /api/app/me/data-scope`), 화면은 키별 문구만 · 못 받으면 지우기 막음
- **2026-11-12**: S3c 확인 2회차 — 새 패널 대비 미달 셋 고침(설명 글자색 · 버튼 `primary`) · 로딩 · 실패 상태 실화면. 공용 버튼 변형 대비는 사용자 결정
- **2026-11-12**: 서버 S3c(루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`): FR-5 done — 내려받기 · 계정 지우기 패널. FR-7(LLM 전송 필드 화면)은 S3d
- **2026-11-06**: 서버 S3a 확인 2회차 — 결함: 만료 세션 `/onboarding` 이 "불러오는 중"에 머묾 → 401 = 세션 없음 · 초대 단계 `698da12b`. 실패 경로 넷 · 만료 세션 셋 실화면
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): FR-4 · FR-2 편집 done. 고침 — 설정 패널(알림 · 홈 배치)이 저장 중 누른 것을 버리던 것(`scope` 로 차례 저장). 커밋 `c1baa77a`
- **2026-11-06**: 서버 S2c 확인 2회차 — 알림 줄 설명 대비(루트 `requirements/reports/checklists/MONEY-S2c-notification.md`)
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): FR-6 done — 셸 `/settings` 알림 패널(`entities/notification` · `features/toggle-alerts`) · 실화면 결함 셋 고침
- **2026-11-05**: FE-REQ-013 FR-80 2단계 확인 단계: 이 REQ 가 주인인 화면 파일의 낡은 이유 주석("토큰이 `localStorage` 라 클라이언트")에 정정 문장(`95829941`, 주석만 · 동작 0). 서버 조회 이관은 `FE-REQ-013` FR-81(국내 주식은 약관상 대상 아님). 루트 `requirements/specs/done/F000-cookie-session-slice.md`
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — 변경 없음 기록 — 셸 홈 카드 계약(`HomeDomain` 에 이미 `household`)은 그대로, BFF 가 가계부 카드를 내기 시작했다(`b162ac6f`)
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`c60f5bfb`): 홈 임시 목표 목록(`GoalsBlock`) 삭제 — `/goals` 가 생겼다. 홈 경계 2 → 1
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 셸 홈 머리 — 프로필 메뉴가 화면이 아니라 공용 머리에서 온다(`e0bce695`). 홈 카드 계약 · 순서 무변경
- **2026-11-02**: 커밋: `20971abf`(shared 패키지 — 카드가 쓰는 `@repo/web-shared`) · `62129b1d`(계약 `@repo/core/home`) · `417076d8`(셸 홈 카드) · `08a3aabf`(`ZoneLink` · 셸 `/settings`) · `0f8683f8`(`note`) · `562adfad`(로그인 상태 `/` → `/home`)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 후속 — `0f8683f8` — 카드 계약에 값 아래 한 줄 `note` 추가(BFF · `@repo/core/home` 같이). 투자 카드가 매입가 숨김을 켰다고 확인된 사람에게 "오늘 처음 본다면" 줄 — 셸 카드가 값 아래 그린다. 실화면 켬/끔 확인
- **2026-11-02**: **in-progress** — FR-1 · 8 완료, FR-2 일부(편집 없음). 셸 `/settings` 는 투자 코치 설정 링크 목록이 됐다(FR-5 · 6 이 붙을 자리). 슬라이스 `requirements/specs/done/MONEY-F1-invest-zone-home-cards-slice.md`
- **2026-10-30**: 신규(to-do)
