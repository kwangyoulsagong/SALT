---
id: FE-REQ-067
feature: F015
area: frontend
kind: UI
title: "머리 > 메뉴 링크 UI 정의"
priority: medium
labels: [UI 정의, 내비]
created: 2026-11-09
revised: 2026-12-03
source: "리서치 `requirements/reports/research/2026-11-09-search-modal-header-nav.md` §2 · §6"
---

## Summary

화면 맨 위 머리의 메뉴 링크 UI를 정의한다.

로고 오른쪽에 글자만 있는 높이 36px 링크가 나란히 놓이고, 지금 메뉴는 면 없이 글자 진하기로만 구분한다. 메뉴는 투자 영역에만 있다(FE-REQ-069).

---

## Layout Explanation

### 메뉴 줄

| Property | Value |
|---|---|
| Direction | Horizontal |
| 링크 사이 Gap | 8px |
| 로고와 간격 | 24px |
| 보이는 폭 | 768px 이상 |

---

### 메뉴 링크

#### Layout

| Property | Value |
|---|---|
| Height | 36px |
| Padding | 8px 14px |
| Border Radius | 9px |
| Typography | 14 / 20 SemiBold |
| 아이콘 | 없음 |
| 밑줄 | 없음 |

#### 상태

| 상태 | 표시 |
|---|---|
| 선택 | 글자 `text.primary`, `aria-current="page"` |
| 미선택 | 글자 `desk.text2`(불투명도 .64) |
| Hover | 바탕 `rgba(7, 25, 76, 0.04)` |
| 키보드 초점 | 2px `border.focus` 외곽선, 간격 2px |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2 FE-REQ-067-02(UI) · FE-REQ-067-03(동작) · FR-3 FE-REQ-067-04 · FR-4 · FR-5 는 되돌림(아래)
  - 되돌림: FR-4(도메인 레일을 머리로) · FR-5(다섯 zone 동시 배포)는 2026-11-10 `FE-REQ-069` 로 되돌림. 결정 D1(안 B)도 함께 되돌림
- **2026-11-20**: 파일만 걸침 — `ADR-012`(RN 폐기 → 휴대폰 PWA `/m`): 주석 · 문서에서 지운 RN REQ 참조를 `ADR-012` 로 바꿨다. 동작 변경 0. 루트 `requirements/specs/done/F019-s0-decision-slice.md`
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — 머리 검색칸 면 하드코딩을 토큰으로, 값 같음
- **2026-11-13**: 서버 S3d 짝(루트 `requirements/specs/done/MONEY-S3d-identity-classify-usage-slice.md`) — 공용 `ZoneNavigation` 마운트 효과에 도메인 방문 계측 한 번(도메인 zone · 공개 경로 아님 · 로그인일 때) · `ZoneLink` `onClick` 칸
- **2026-11-10**: D1 되돌림 — `FE-REQ-069`(`f193c6aa`, 커밋 대조 `29b9a212`): 레일 복원 · 머리 = 투자 zone 메뉴 · 검색칸 투자 zone 만. 링크 · 검색칸 값은 이어 씀
- **2026-11-10**: in-progress → done — zone 전환 계측(A/B 운영 빌드 `a1a2feea` vs `0602fdad` · 순수 CDP · Chrome 157): prerender 적중 10/10 vs 10/10, 누름→보임 중앙 2·1 vs 1·1ms, 미적중 80·73 vs 119·73ms — 퇴행 0. 재는 법 보완 — 포인터를 올린 **직후**(moderate 200ms 전) 세션을 끊는다
- **2026-11-09**: D1 = 안 B · to-do → in-progress — FR-1~5 `334084aa`: 머리에 홈 · 저축 · 가계부 · 투자 링크 + 검색칸, 왼쪽 레일 삭제, 768~1023 은 하단 탭 그대로(같은 항목 두 벌, 폭으로 하나만), 링크는 같은 `AppTabLink`(prerender 표지 · 계측 · 대기 문구 끔), 문서 간 전환 이름 `rail` 삭제(`header` · `bottom` 남음), `/` 판정 순수 함수 + 경계 표 테스트. 정정 문서 `FE-REQ-054` FR-1 · `screen-desktop.md` §1 · §3 · `FE-REQ-047` · 메모리 `app-nav-tab-style`. 이 안은 11-10 되돌림
- **2026-11-09**: 신규(to-do) — 안 A(투자 하위 내비만 머리) · 안 B(도메인 레일을 머리로) 결정 대기(D1). 안 A 는 고르지 않음. 참고 국내 증권 앱 웹은 머리 52 안에 내비 링크 + 오른쪽 검색칸
- **2026-11-09**: 신규 · 안 B 구현(`334084aa`, `FE-REQ-054` FR-1)
