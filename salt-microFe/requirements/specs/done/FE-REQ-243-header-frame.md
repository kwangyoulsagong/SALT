---
id: FE-REQ-243
split_from: FE-REQ-067
feature: F015
area: frontend
kind: UI
title: "머리 > 틀 UI 정의"
priority: medium
labels: [UI 정의, 내비]
created: 2026-11-09
revised: 2026-12-03
source: "리서치 `requirements/reports/research/2026-11-09-search-modal-header-nav.md` §2 · §6"
---

## Summary

화면 맨 위 머리 틀 UI를 정의한다.

높이 60px 투명 머리에 로고, 영역 메뉴, 검색창, 알림 벨, 프로필 메뉴가 왼쪽에서 오른쪽으로 놓인다. 모든 영역이 같은 머리를 쓰고 메뉴와 검색창 자리만 투자 영역이 채운다.

---

## Layout Explanation

### 머리

| Property | Value |
|---|---|
| Height | 60px |
| Padding Left · Right | 24px |
| Gap | 8px |
| 정렬 | 세로 가운데 |
| Background | 투명 |
| 767px 이하 | 숨김 |
| 로그인 · 온보딩 | 머리 없음 |

---

### 배치 순서

| 순서 | 요소 |
|---|---|
| 1 | 로고(홈으로 가는 링크) |
| 2 | 영역 메뉴(투자만) |
| 3 | 남는 여백 |
| 4 | 검색창(투자만) |
| 5 | 알림 벨 |
| 6 | 프로필 메뉴 |

- 도메인 이동은 머리가 아니라 왼쪽 레일(1024px 이상)과 하단 탭(768~1023px)에 있다(FE-REQ-069).

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-067 의 FR-3 이 이 파일
- **2026-11-26**: 머리 높이 52px 에서 60px 로
- **2026-11-10**: 레일 복원(`FE-REQ-069`)
