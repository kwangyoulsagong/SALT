---
id: FE-REQ-245
split_from: FE-REQ-069
feature: F015
area: frontend
kind: UI
title: "투자 > 포트폴리오 페이지 구성 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-10
revised: 2026-12-03
source: "리서치 `requirements/reports/research/2026-11-10-invest-header-portfolio.md`"
---

## Summary

포트폴리오 페이지 구성의 UI를 정의한다.

`/portfolio`에는 포지션, 보유 목록, 매입가 숨김 토글이 위에서 아래로 놓인다. 코치 리포트에는 보유 목록이 없다.

---

## Layout Explanation

### 본문 순서

| 순서 | 영역 |
|---|---|
| 1 | 포지션(`FE-REQ-348`) |
| 2 | 보유 목록 |
| 3 | 토글 `매입가 숨기기` |

### 로그아웃 상태

- 본문 전체를 로그인 안내 유리막으로 덮는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4 이 파일
- **2026-11-18**: 맨 위에 포지션 추가
- **2026-11-10**: 코치 리포트에서 보유를 떼어 페이지로 만듦, 로그인 안내 유리막
