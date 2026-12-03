---
id: FE-REQ-345
split_from: FE-REQ-029
feature: F004
area: fe
kind: PERF
title: "투자 > 코치 > 번들 · 리렌더 성능 정의"
priority: high
labels: [성능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 화면들의 번들 크기와 리렌더 범위를 정의한다.

클라이언트 코드는 상호작용이 있는 곳에만 둔다.

---

## Requirements

### 번들

| 항목 | 기준 |
|---|---|
| 코치 리포트 클라이언트 JS 증가 | gzip 40KB 이하 |
| 패널과 상세 증가 | gzip 25KB 이하 |
| `"use client"` | 상호작용이 있는 곳에만 |
| `@repo/ui` | subpath import |
| 새 의존성 | 늘어난 크기를 PR 에 적는다 |

### 리렌더

| 항목 | 기준 |
|---|---|
| 주문 전 점검 입력 | 다른 영역을 다시 그리지 않는다 |
| 성적표 정렬 | 표만 |
| 기간 탭 | 주소만 바꾸고 페이지를 다시 부르지 않는다 |
| `memo` · `useMemo` | 미리 붙이지 않는다 |
| 목록 key | index 를 쓰지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-31 ~ 34 · 40 ~ 43 · 75 (FE-REQ-029 에서 나눔)
