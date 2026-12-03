---
id: FE-REQ-066
feature: F000
area: frontend
kind: UI
title: "검색 > 검색 모달 > 틀 · 검색칸 · 안내 바 UI 정의"
priority: medium
labels: [UI 정의, 검색]
created: 2026-11-09
revised: 2026-12-03
source: "리서치 `requirements/reports/research/2026-11-09-search-modal-header-nav.md`"
---

## Summary

검색 모달의 틀, 검색칸, 안내 바의 UI를 정의한다.

화면 위쪽에 640px 폭의 모달이 뜨고, 위에 검색칸, 아래에 키 안내가 있다.

---

## Layout Explanation

### 모달 틀

| Property | Value |
|---|---|
| Width | 최대 640px |
| Height | 최대 600px, 화면 높이에서 16px 뺀 값 이하 |
| 위치 | 위에서 8px |
| 모서리 | 16px |
| 그림자 | `0 12px 28px -4px rgba(0,0,0,.12), 0 8px 56px -4px rgba(0,0,0,.1)` |
| 바탕 | 흰색 |
| 배경 막 | 없다 |
| 등장 | 배경 움직임 없음 |
| 닫기 버튼 | 없다 |

---

### 검색칸

#### Layout

| Property | Value |
|---|---|
| Padding | 12px 12px 8px |
| Gap | 12px |

#### 입력

| Property | Value |
|---|---|
| Height | 40px |
| 모서리 | 10px |
| Typography | 15 SB |
| Placeholder | `종목명 · 심볼 · 종목 코드` |

#### 추적 수

| Property | Value |
|---|---|
| Text | `추적 {n} / {m}` |
| Typography | 12 / 16 SB, 가득 차면 Bold |
| 설명 풍선 | `보유 종목은 늘 추적되고 세지 않아요` |

- 검색 중에는 작은 회색 회전 표시가 보인다 (접근성 이름 `검색하는 중이에요`).

---

### 본문

| Property | Value |
|---|---|
| Padding | 0 12px 12px |
| Gap | 16px |
| Scroll | 본문만 스크롤 |
| 묶음 제목 | 14 / 20 Bold |
| 보조 문구 | 13 / 20 SB, 보조 글자색 |
| 목록 간격 | 2px |

---

### 안내 바

| Property | Value |
|---|---|
| Height | 52px |
| Padding | 좌우 20px |
| 위 경계선 | 1px |
| 바탕 | `rgba(253,253,255,.75)` |
| Typography | 14 / 20 M, `neutral[700]` |
| 문구 | `↵ 종목으로 이동하기`, `↑↓ 탐색하기`, `ESC 지우기 · 닫기` |
| 키 표시 | 최소 28×24px, 모서리 6px, 12 SB |
| 767px 이하 | 숨긴다 |

---

### 머리 검색칸

| Property | Value |
|---|---|
| 위치 | 투자 화면 머리 |
| Size | 200×32px |
| Text | `종목 검색`, `/ 를 눌러 검색해요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2 이 파일 · FR-1 · FR-5 · FR-6 FE-REQ-066-05 · FR-3 FE-REQ-066-02 · FR-4 FE-REQ-066-03 · FR-7 이 파일 · FR-8 FE-REQ-066-04, 06
- **2026-11-26**: 모달 등장 시간을 공통 움직임 값으로 변경 (FE-REQ-062)
- **2026-11-19**: 색을 토큰으로 변경, 값은 같음 (FE-REQ-047)
- **2026-11-10**: 검색 진입을 투자 화면으로 한정 (FE-REQ-069), 로그인 없이도 검색 결과 표시 (ADR-011)
- **2026-11-09**: 처음 정의
