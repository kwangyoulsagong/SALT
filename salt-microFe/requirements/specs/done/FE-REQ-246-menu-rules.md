---
id: FE-REQ-246
split_from: FE-REQ-069
feature: F015
area: frontend
kind: FUNC
title: "투자 > 머리 메뉴 > 선택과 자산군 동작 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-11-10
revised: 2026-12-03
source: "리서치 `requirements/reports/research/2026-11-10-invest-header-portfolio.md`"
---

## Summary

투자 머리 메뉴의 선택 판정과 자산군 결정 동작을 정의한다.

주소가 선택 메뉴와 코인, 주식 구분을 정한다.

---

## Feature Description

### 선택 판정

| 항목 | 동작 |
|---|---|
| 종목 상세 | 국내 종목 코드면 `주식`, 아니면 `코인` |
| `/coach/signals` 아래 | `리포트` |
| `/search` | 선택 없음 |

### 자산군

| 항목 | 동작 |
|---|---|
| 결정 | 주소의 `?asset=`. 머리 링크, 새로고침, 뒤로 가기가 같은 값 |
| 본문 | 코인, 국내 탭을 두지 않는다 |
- 예: `/investments?asset=kr_stock`을 새로 고치면 주식이 그대로 열린다.

### 주식 메뉴 노출

| 항목 | 동작 |
|---|---|
| 국내 시세를 쓸 수 있음 | `주식`을 보인다. 로그인하지 않아도 같다 |
| 확인 전이거나 쓸 수 없음 | 숨긴다 |
| 숨긴 상태에서 `?asset=kr_stock` | `코인`을 선택으로 표시 |

### 단축키

- `/` 키 검색은 투자 화면에서만 동작한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2, FR-3, FR-5 이 파일
- **2026-11-10**: 주소로 자산군 결정, 국내 시세 공개(`ADR-011`)
