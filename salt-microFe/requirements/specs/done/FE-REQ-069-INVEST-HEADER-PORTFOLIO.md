---
id: FE-REQ-069
feature: F015
area: frontend
kind: UI
title: "투자 > 머리 메뉴 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-10
revised: 2026-12-03
source: "리서치 `requirements/reports/research/2026-11-10-invest-header-portfolio.md`"
---

## Summary

투자 머리 메뉴의 UI를 정의한다.

도메인 이동은 왼쪽 레일과 하단 탭(`FE-REQ-054`)이 맡고, 투자 화면의 머리에는 투자 메뉴 일곱 개와 검색창이 들어간다.

---

## Layout Explanation

### 머리 구성

| 순서 | 요소 | 다른 도메인 |
|---|---|---|
| 1 | 로고 | 있음 |
| 2 | 투자 메뉴 | 없음 |
| 3 | 빈 공간 | |
| 4 | 검색창 | 없음 |
| 5 | 알림 벨 | 있음 |
| 6 | 프로필 | 있음 |

#### Layout

| Property | Value |
|---|---|
| 높이 | 60px |
| 좌우 여백 | 24px |
| 메뉴 왼쪽 여백 | 24px |
| 메뉴 사이 | 8px |
| 메뉴 표시 폭 | 768px 이상 |

### 메뉴

| 메뉴 | 주소 |
|---|---|
| `코인` | `/investments` |
| `주식` | `/investments?asset=kr_stock` |
| `포트폴리오` | `/portfolio` |
| `적립` | `/plan` |
| `리포트` | `/coach/report` |
| `코치 대화` | `/coach/chat` |
| `코치 설정` | `/coach/settings` |

| Property | Value |
|---|---|
| 높이 | 36px |
| 여백 | 8px 14px |
| 모서리 | 9px |
| 글자 | 14px, 줄 높이 20, 굵기 600 |
| 영역 이름(스크린리더) | `투자 메뉴` |

| 상태 | 표시 |
|---|---|
| 미선택 | 보조 글자색 |
| 선택 | 진한 글자색 |
| 올려놓음 | 배경 rgba(7, 25, 76, 0.04) |

### 검색창

| Property | Value |
|---|---|
| 크기 | 200 x 32px, 모서리 8 |
| 표시 폭 | 1024px 이상 |
| 1024px 미만 | 입력창 없이 `/` 키만 |
| 도메인 | 투자 화면에서만 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3, FR-6 이 파일 · FR-4 FE-REQ-069-02 · FR-2, FR-5 의 동작 FE-REQ-069-03
- **2026-11-19**: `적립` 메뉴, 페이지 틀 변경(`FE-REQ-047`)
- **2026-11-18**: `코치 대화` 메뉴, 알림 벨, 포지션 추가
- **2026-11-10**: 신규와 완료. 왼쪽 레일 복원(`FE-REQ-067` D1을 되돌림), 로그인 없이 보기(`ADR-011`, `FE-REQ-065`)
