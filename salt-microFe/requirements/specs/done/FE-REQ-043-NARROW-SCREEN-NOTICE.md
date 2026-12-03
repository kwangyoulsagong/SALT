---
id: FE-REQ-043
feature: F007
area: fe
kind: UI
title: "공통 > 좁은 화면 안내 UI 정의 — 768px 미만이면 데스크톱 이동 안내 한 장"
priority: medium
labels: [UI 정의, 공통]
created: 2026-09-30
revised: 2026-12-03
source: 사용자 결정 2026-09-30 — 휴대폰 화면은 별도 화면이 맡고, 웹은 좁은 화면에서 PC 접속을 안내한다
---

## Summary

화면 폭이 768px 미만일 때 모든 라우트 대신 보이는 안내 한 장의 UI를 정의한다.

위 옅은 그라데이션 · 서비스 이름 · 두 줄 제목 · 모니터 안 PC 스크린샷 · 회색 카드(두 번째 스크린샷) · 안내 문구 · 링크 복사 버튼으로 이루어진다. 대응하는 `/m` 화면이 있는 주소는 휴대폰에서 `/m` 으로 이동하고, 없는 주소만 이 안내를 보인다(`FE-REQ-071` FR-8).

---

## Layout Explanation

### 안내 한 장

#### Layout

| Property | Value |
|---|---|
| 표시 조건 | 폭 767px 이하 |
| 본문 | 같은 폭에서는 숨김 |
| 구성 | 서비스 이름 → 두 줄 제목 → 모니터 안 스크린샷 → 회색 카드 → 안내 문구 → 버튼 |
| 위 배경 | 옅은 그라데이션 |
| 휴대폰 그림 | 없음 |

#### 문구

| 대상 | 표시 |
|---|---|
| 버튼 위 문구 | `데스크톱으로 이동해 주세요` |
| 단어 | `거래` 라고 쓰지 않는다(주문 실행 없음) |

#### 스크린샷

| Property | Value |
|---|---|
| 파일 | `public/narrow-screen/investments.webp` · `detail.webp` |
| 기준 | 고정 데이터 1440 × 900 |
| 로딩 | lazy — 넓은 화면에서는 받지 않는다 |

#### 링크 복사 버튼

| Property | Value |
|---|---|
| Component | 기본 `Button` primary |
| Background | 보라 `#7949FF` |
| Color | 흰색(대비 4.99:1) |
| Text | `PC 링크 복사하기` |
| 누르면 | 지금 주소를 클립보드로 복사 |
| 결과 | 한 줄 안내. 실패하면 주소창 복사 안내 |

### 하지 않는 것

| 대상 | 사유 |
|---|---|
| 좁은 화면용 반응형 배치 | 휴대폰 화면은 `/m` 이 맡는다 |
| 앱 설치 링크 · QR | 앱이 없다(`ADR-012`) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 파일 중간에 섞여 있던 Changelog 줄을 아래에 모았다
  - 구현: 가르는 것은 CSS 미디어 쿼리뿐(`max-width: 767px`) — `AppShell` 이 본문과 `NarrowScreenNotice` 를 같이 렌더, 서버는 폭을 모르므로 JS 분기 없음(하이드레이션 · 깜빡임). 문구 `NARROW_SCREEN_MESSAGES`(`shared/i18n`). 결과 `aria-live`. 예외: 공개 zone(`web-tips`)은 `PublicShell` 이라 안내를 띄우지 않는다(`FE-REQ-058` FR-7)
  - 결정: 버튼 색은 앱 기본 보라(사용자 2026-09-30). FR-1~6 중 FR-6(앱 웹뷰에서 안내 끄기 — `SALTApp/` UA · `data-embed`)은 `FE-REQ-072` 에서 걷었다
- **2026-11-26**: 걸침 — `FE-REQ-062`(`feat/fe-req-062-interaction-motion`): 본문 `main` 을 `RouteMain`(같은 zone 안 이동 때 본문 투명도)으로 — 768 미만 안내 · 랜드마크 하나 그대로
- **2026-11-20**: `FE-REQ-072` 가 걸침(`feat/fe-req-072-mobile-screens`) — 768 미만 안내에서 앱 웹뷰 예외(`data-embed`)를 뺐다 — 앱이 없다(`ADR-012`). 휴대폰은 `/m` 으로 이동, 대응표 밖은 안내 그대로. 루트 `requirements/specs/done/F019-s2-mobile-screens-slice.md`
- **2026-11-20**: `ADR-012`(RN 폐기 → 휴대폰 PWA `/m`) — 안내 버튼 위 문구 "PC로 접속해 주세요" → **"데스크톱으로 이동해 주세요"**(사용자). 안내는 대응 `/m` 화면이 없는 데스크톱 경로의 대비로 남는다(`FE-REQ-071` FR-8). FR-6 앱 웹뷰 계약은 `FE-REQ-072` FR-4 에서 걷는다. 루트 `requirements/specs/done/F019-s0-decision-slice.md`
- **2026-11-19**: 파일만 걸침 — 뉴스 창 · 거래 시트를 나중에 받는 공용 훅 `useLazyComponent`(청크 실패면 화면 그대로 · 한 줄 `BOUNDARY_MESSAGES.lazyFailed`). 루트 `WEB-perf-req-close-slice.md` 판단 12
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침 — `AppShell` 머리 오른쪽에 벨. 좁은 화면 안내 무변경. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-17**: **F017 v4 순서 6 — 화면 정리**(`feat/f017-v4-s6-screen-cleanup`, 파일만 걸침) — `@repo/core/embed` 에 `IN_APP_WEBVIEW` 선택자 — 앱 웹뷰에서만 패널 글자 13 · 누름 칸 44(`RN-REQ-032` FR-7). 좁은 화면 안내 규칙은 그대로
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/web-shared/src/i18n/messages.ts` — 유리막(`SignInGlass` · `SignInRequired`) · 머리 프로필 자리 "로그인"
- **2026-11-10**: 커밋 대조 — 위 `FE-REQ-069` 줄의 커밋 `f193c6aa`
- **2026-11-10**: `AppNavigation.css.ts` 폭 주석(레일 복원) — 768 미만 안내 그대로 · 390 웹뷰 머리 · 레일 숨김 확인(`FE-REQ-069`)
- **2026-11-09**: FE-066 · 067(검색 모달 · 머리 내비 — 커밋 `334084aa`, 루트 `requirements/specs/in-progress/FE-066-067-search-header-slice.md`) — `AppNavigation.css.ts` 폭 주석 — 768 미만 안내 그대로(머리 · 하단 탭 없음). 390 웹뷰에서 검색 모달 358 폭 · 넘침 0
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: **제외 하나** — 공개 zone(`web-tips`)은 `PublicShell` 이라 768 미만 안내를 띄우지 않는다(`FE-REQ-058` FR-7). 문구 파일(머리 주인)에 `TIMELY_TIP_MESSAGES` 추가 — 기존 export 무변경
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 앱 머리(이 REQ 가 `AppNavigation.css.ts` 머리 주석 주인) — 계정 메뉴가 본문에 깔리던 것 `zIndex` 로 고침(`99efcd15`, `FE-REQ-054` 결함)
- **2026-11-04**: 재설계는 `FE-REQ-061`(to-do) — 위아래(안내 높이 1,007~1,033 > 화면 600~900 · 버튼이 첫 화면 밖) · 옛 투자 화면 그림 · 투자 문구만. 이 REQ 의 결정(CSS 로만 · 웹뷰 끔 · "거래" 금지 · 보라 버튼)은 그대로 이어받는다
- **2026-11-03**: MONEY-S1b — `cdeb5f7c` 공용 문구 파일(머리에 이 REQ)에 `AMOUNT_INPUT_MESSAGES` 추가. 기존 export 무변경
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 커밋 대조 — `d80a7ac8` 은 레일 라벨 색만(대비 6.45) · 이 REQ 의 768 경계 무변경
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 커밋 대조 — `378d8a1c` 공개 화면용 `columnBare`(하단 탭 여백 없음) · 이 REQ 의 768 경계 그대로. 퇴행 수정은 `6ddcb284`
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — **퇴행 수정** `6ddcb284` — 내비 틀이 768 미만에서도 화면 높이를 잡아 일반 브라우저 390 에서 좁은 화면 안내가 844px 아래(빈 한 화면 뒤)에서 시작했다 → 0. 앱 웹뷰 태블릿(820)의 숨은 하단 탭 여백 56px → 0(일반 820 은 56 유지)
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 커밋 대조 — `@repo/ui` `AppNavigation` 스타일이 이 REQ 의 768 경계를 같이 쓴다(768 미만에는 레일 · 하단 탭 · 머리 없음, `5a86dafa` · `4c234835`). 안내 화면 무변경
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — `AppShell` 이 본문을 앱 내비게이션으로 감싼다(`e0bce695`). 768 미만 안내 · main 랜드마크 하나 · 앱 웹뷰 안내 끔은 그대로 — 실측: 앱 웹뷰 390 에서 레일 · 하단 탭 · 머리 모두 숨김, 넘침 0
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`). 파일 5개(경로 이동 내용 무변경 3 · 수정 2 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- **2026-09-30**: FR-5 버튼을 앱 기본 보라로 · FR-6 앱 웹뷰 계약(`SALTApp/` User-Agent) 추가
- **2026-09-30**: 초판 · FR-1~5
