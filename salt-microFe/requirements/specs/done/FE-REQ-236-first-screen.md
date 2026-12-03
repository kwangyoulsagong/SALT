---
id: FE-REQ-236
split_from: FE-REQ-066
feature: F000
area: frontend
kind: UI
title: "검색 > 검색 모달 > 첫 화면 UI 정의"
priority: medium
labels: [UI 정의, 검색]
created: 2026-11-09
revised: 2026-12-03
source: "리서치 `requirements/reports/research/2026-11-09-search-modal-header-nav.md`"
---

## Summary

검색어가 없을 때의 검색 모달 UI를 정의한다.

최근 검색 칩, 거래대금 상위 종목, 지금 뜨는 업종을 위에서부터 보여 준다.

---

## Layout Explanation

### 최근 검색

#### 칩

| Property | Value |
|---|---|
| 제목 | `최근 검색` |
| Height | 28px |
| 모서리 | 999px |
| 바탕 | `rgba(7,25,76,.04)` |
| Typography | 13 / 20 SB |
| 삭제 | 칩마다 `×` 12px (접근성 이름 `최근 검색 '{검색어}' 지우기`) |
| 최대 | 10개 |

---

### 거래대금 상위

| Property | Value |
|---|---|
| 제목 | `거래대금 상위` |
| 묶음 | `코인` 5행, `국내 주식` 5행 |
| 기준 시각 | `{시각} 기준` |
| 행 | 순번(폭 18px, 14 / 20 SB), 로고 32px, 이름, 등락률 |
| 종목 코드 | 보이지 않는다 |

---

### 지금 뜨는 업종

| Property | Value |
|---|---|
| 제목 | `지금 뜨는 업종` |
| 설명 | `업종 지수 등락률 순 · {시각} 기준` |
| 행 | 순번(폭 36px), 업종 이름, 등락률 |

---

### 불러오는 중

| 대상 | 표시 |
|---|---|
| 첫 화면 | 높이 44px 뼈대 5줄 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 · FR-8 의 뜨는 업종
