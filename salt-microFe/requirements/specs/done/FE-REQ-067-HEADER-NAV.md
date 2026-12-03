---
id: FE-REQ-067
feature: F015
area: frontend
kind: UI
title: "머리 > 메뉴 링크 · 검색칸 UI 정의"
priority: medium
labels: [UI 정의, 내비]
created: 2026-11-09
revised: 2026-12-03
source: 사용자 2026-11-09 — "우리도 투자 탭은 헤더로 하는 게 맞아 보인다" · "이건 새 REQ 로". 리서치 `requirements/reports/research/2026-11-09-search-modal-header-nav.md` §2 · §6
---

## Summary

화면 맨 위 머리의 메뉴 링크와 검색칸 UI를 정의한다. 머리는 `@repo/ui` `AppNavigation` 하나이고 zone 마다 다시 만들지 않는다.

도메인 이동은 왼쪽 레일이고, 머리는 그 도메인의 메뉴 자리다(`FE-REQ-069`). 메뉴 링크와 검색칸의 값은 이 문서를 따른다.

---

## Layout Explanation

### 머리 메뉴 링크 (FR-1)

#### Layout

| Property | Value |
|---|---|
| Height | 36px |
| Padding | 8px 12px |
| Border Radius | 9px |
| Typography | 14 / 20 SemiBold |
| 밑줄 | 없음 |
| 면 | 없음 |

#### 상태

| 상태 | Color |
|---|---|
| 선택 | `desk.text1`(1단) |
| 미선택 | `desk.text2`(2단, 불투명도 .64) |

### 검색칸 (FR-2)

#### Layout

| Property | Value |
|---|---|
| 위치 | 머리 오른쪽 |
| Size | 200 × 32px |
| Border Radius | 8px |
| Background | 옅은 면 |
| Border | 1px, 면과 같은 색 |
| 768~1023 | 칸을 숨긴다(하단 탭 화면) |

#### 안내 글

| Property | Value |
|---|---|
| Text | `/ 를 눌러 검색해요` |
| Color | 회색 700 |
| 누르면 | 검색 모달(`FE-REQ-066`)을 연다 |

### 머리 틀 (FR-3)

| Property | Value |
|---|---|
| 구성 | 로고 → 메뉴 링크 → 검색칸 → 알림 · 프로필 |
| 만드는 곳 | `AppNavigation` 하나. zone 은 칸 내용만 바꾼다 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 본문은 지금 기준(머리 = zone 메뉴 자리, `FE-REQ-069`)만 남겼고 안 B 의 레일 삭제(FR-4 · FR-5)는 아래 항목에 기록한다
  - 구현: 링크 `aria-current="page"` · 검색칸 `@repo/ui` `AppNavigationSearch`(투자 zone 은 모달 버튼) · zone 은 `AppShell` `headerSearch` 로 칸만 바꾼다 · 검색칸 안 글자색은 실측 `#6B7684` 가 대비 미달이라 회색 700(axe)
  - 확인: 실측 36 / 14 / 600 · 1단 · 2단(네 zone × 네 폭) · 홈 · 투자 · 저축 · 가계부 × 1024 · 1280 · 1440 · 1600 넘침 0 · 머리 axe 0 · `/` 단축키 · 링크 Tab. 검증 `reports/checklists/FE-REQ-067.md`
- **2026-11-20**: 파일만 걸침 — `ADR-012`(RN 폐기 → 휴대폰 PWA `/m`): 주석 · 문서에서 지운 RN REQ 참조를 `ADR-012` 로 바꿨다. 동작 변경 0. 루트 `requirements/specs/done/F019-s0-decision-slice.md`
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — 머리 검색칸 면 하드코딩을 토큰으로, 값 같음
- **2026-11-13**: 서버 S3d 짝(루트 `requirements/specs/done/MONEY-S3d-identity-classify-usage-slice.md`) — 공용 `ZoneNavigation` 마운트 효과에 도메인 방문 계측 한 번(도메인 zone · 공개 경로 아님 · 로그인일 때) · `ZoneLink` `onClick` 칸
- **2026-11-10**: D1 되돌림 — `FE-REQ-069`(`f193c6aa`, 커밋 대조 `29b9a212`): 레일 복원 · 머리 = 투자 zone 메뉴 · 검색칸 투자 zone 만. 링크 · 검색칸 값은 이어 씀
- **2026-11-10**: in-progress → done — zone 전환 계측(A/B 운영 빌드 `a1a2feea` vs `0602fdad` · 순수 CDP · Chrome 157): prerender 적중 10/10 vs 10/10, 누름→보임 중앙 2·1 vs 1·1ms, 미적중 80·73 vs 119·73ms — 퇴행 0. 재는 법 보완 — 포인터를 올린 **직후**(moderate 200ms 전) 세션을 끊는다
- **2026-11-09**: D1 = 안 B(사용자) · to-do → in-progress — FR-1~5 `334084aa`: 머리에 홈 · 저축 · 가계부 · 투자 링크 + 검색칸, 왼쪽 레일 삭제, 768~1023 은 하단 탭 그대로(같은 항목 두 벌, 폭으로 하나만), 링크는 같은 `AppTabLink`(prerender 표지 · 계측 · 대기 문구 끔), 문서 간 전환 이름 `rail` 삭제(`header` · `bottom` 남음), `/` 판정 순수 함수 + 경계 표 테스트. 정정 문서 `FE-REQ-054` FR-1 · `screen-desktop.md` §1 · §3 · `FE-REQ-047` · 메모리 `app-nav-tab-style`. 이 안은 11-10 되돌림
- **2026-11-09**: 신규(to-do) — 안 A(투자 하위 내비만 머리) · 안 B(도메인 레일을 머리로) 결정 대기(D1). 안 A 는 고르지 않음. 참고 국내 증권 앱 웹은 머리 52 안에 내비 링크 + 오른쪽 검색칸
