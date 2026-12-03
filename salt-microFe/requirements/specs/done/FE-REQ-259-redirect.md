---
id: FE-REQ-259
split_from: FE-REQ-072
feature: F019
area: frontend
kind: FUNC
title: "휴대폰 > 화면 이동 기능 정의"
priority: high
labels: [기능 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "ADR-012"
---

## Summary

휴대폰에서 `/m` 화면으로 보내는 이동 동작을 정의한다.

휴대폰으로 데스크톱 주소를 열면 대응하는 `/m` 화면이 열린다.

---

## Feature Description

### 휴대폰에서 데스크톱 주소를 열 때

| 데스크톱 주소 | 이동 |
|---|---|
| `/`, `/login` | `/m/login` |
| `/home` | `/m/home` |
| `/goals`, `/goals/{id}` | `/m/goals`, `/m/goals/{id}` |
| `/goals/new`, `/goals/addgoals` | 이동하지 않는다 |
| `/household` | `/m/household` |
| `/investments`, `/investments/{symbol}` | `/m/investments`, `/m/investments/{symbol}` |
| `/coach/report` | `/m/coach/report` |

| 항목 | 동작 |
|---|---|
| 이동 대상 | 휴대폰의 주소 이동(GET)만. 태블릿, 검색 로봇, 미리 불러오기는 그대로 둔다 |
| 쿼리 | 그대로 붙는다 |
| 데스크톱 화면 고르기 | `데스크톱 화면으로 보기`를 누르면 30일 동안 이동하지 않는다 |
| 표에 없는 주소 | 이동하지 않는다 |

- 예: 휴대폰에서 `/goals/abc`를 열면 `/m/goals/abc`가 열린다.

---

### 휴대폰 화면 안의 이동

| 항목 | 동작 |
|---|---|
| 서버가 준 데스크톱 주소 | `/m` 화면이 있으면 그 화면으로 바꿔 연다 |
| `/m` 화면이 없는 주소 | 데스크톱 화면으로 이동한다 |
| 코치 리포트 | 하단 `투자` 탭이 선택된 상태로 보인다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · FR-4
