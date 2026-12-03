---
id: FE-REQ-189
split_from: FE-REQ-047
feature: F000
area: frontend
kind: UI
title: "데스크톱 > 화면 틀 > 글자와 색 UI 정의"
priority: high
labels: [UI 정의, 데스크톱]
created: 2026-10-30
revised: 2026-12-03
status: done
---

## Summary

데스크톱 화면의 글자 단계와 색의 UI를 정의한다.

글자는 다섯 단계, 글자색은 두 단계를 쓴다.

---

## Layout Explanation

### 글자 단계

| 단계 | Typography | 쓰는 곳 |
|------|------------|---------|
| 제목 | 18/24 700 | 화면 제목 |
| 섹션 | 14/20 600 | 섹션 탭, 내비게이션 |
| 본문 | 13/20 600 | 표 행, 목록 행, 칩, 값 |
| 라벨 | 12/16 500 | 표 머리, 출처, 시각 |
| 가격 | 24/32 700 | 상세 머리, 금액 카드 주인공 |

- 숫자는 고정폭 숫자를 쓴다.

---

### 글자색

| 이름 | Color | 쓰는 곳 |
|------|-------|---------|
| 1단 | `rgba(26, 31, 41, 0.89)` | 제목, 값, 선택한 탭 |
| 2단 | `rgba(22, 31, 46, 0.64)` | 설명, 라벨, 선택하지 않은 탭 |
| 3단 | `rgba(18, 31, 51, 0.47)` | 구분선, 아이콘. 글자에는 쓰지 않는다 |
| `text.tertiary`, `text.lightGray` | `#616871` | 보조 글자 |

---

### 글꼴

| Property | Value |
|----------|-------|
| Font Family | `-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif` |
| 웹 글꼴 | 받지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-047 에서 나눔
