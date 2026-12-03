---
id: FE-REQ-043
feature: F007
area: fe
kind: UI
title: "공통 > 좁은 화면 안내 UI 정의"
priority: medium
labels: [UI 정의, 공통]
created: 2026-09-30
revised: 2026-12-03
---

## Summary

좁은 화면 안내 한 장의 UI를 정의한다.

폭 767px 이하에서 앱 본문 대신 서비스 이름, 두 줄 제목, 모니터 모양의 PC 스크린샷, 회색 카드, 안내 문구, 링크 복사 버튼이 세로로 놓인다.

---

## Layout Explanation

### 화면

| Property | Value |
|---|---|
| Direction | Vertical, 가운데 정렬 |
| Min Height | 100vh |
| Padding | 20px 16px 32px |
| Background | 위 `#DCE8FB` 에서 34% 지점의 `background.white` 로 그라데이션 |
| 줄바꿈 | 단어 단위 |

### 서비스 이름

| Property | Value |
|---|---|
| 정렬 | 왼쪽 |
| Typography | 18px / 800 |

### 제목

| Property | Value |
|---|---|
| Text | `더 큰 화면으로,` / `더 자세하게 분석해요` |
| Typography | 22 / 32 B, 가운데 |
| Margin | 위 56px, 아래 32px |

### 모니터

| Property | Value |
|---|---|
| Max Width | 260px |
| 베젤 | Padding 6px, Radius 10px, `neutral.800` |
| 목 | 44 × 26 |
| 받침 | 120 × 10 |
| 화면 비율 | 16:10, 왼쪽 위 기준으로 자름 |
| Alt | `PC 화면의 투자 분석 — 시세 표와 코치 판단 패널` |

### 회색 카드

| Property | Value |
|---|---|
| Max Width | 400px |
| Margin Top | 48px |
| Padding | 28px 24px 0 |
| Radius | 24px |
| Background | `background.primary` |

| 요소 | 문구 | Typography |
|---|---|---|
| 제목 | `차트 · 판단 · 성적을` / `한 화면에서` | 19 / 28 B |
| 본문 | `넓은 화면에서 차트와 코치 판단, 과거 성적을 나란히 볼 수 있어요` | 15 / 23, `neutral.700` |
| 스크린샷 | 윗줄에 점 3개가 있는 브라우저 창 (Alt `PC 화면의 종목 상세 — 코치 판단과 과거 성적`) | |

### 아래 영역

| Property | Value |
|---|---|
| Max Width | 400px |
| Margin Top | 28px |

| 요소 | 값 |
|---|---|
| 안내 문구 | `데스크톱으로 이동해 주세요` (15px) |
| 버튼 | `PC 링크 복사하기` — `Button` primary, large, 폭 100% |
| 결과 줄 | 13 / 20, `neutral.700`, 최소 높이 20px |
| 복사 성공 | `링크를 복사했어요` |
| 복사 실패 | `복사하지 못했어요 · 주소창의 링크를 복사해 주세요` |

### 스크린샷 파일

| Property | Value |
|---|---|
| 파일 | `/narrow-screen/investments.webp`, `/narrow-screen/detail.webp` |
| 원본 크기 | 1440 × 900, 고정 데이터 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2 · 3 · 5 이 파일 · FR-1 · 4 FE-REQ-043-02 / FR-6 은 FE-REQ-072 에서 삭제
- **2026-11-20**: 안내 문구를 `데스크톱으로 이동해 주세요` 로 변경, 앱 웹뷰 예외 삭제(ADR-012 · FE-REQ-071 FR-8 · FE-REQ-072)
- **2026-11-05**: 공개 zone 은 안내 제외(FE-REQ-058 FR-7)
- **2026-11-03**: 일반 브라우저에서 안내가 한 화면 아래에서 시작하던 결함 수정(FE-REQ-054)
- **2026-09-30**: 초판
