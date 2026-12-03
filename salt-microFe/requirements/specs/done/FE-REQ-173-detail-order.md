---
id: FE-REQ-173
split_from: FE-REQ-040
feature: F010
area: fe
kind: UI
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §9 · §10 슬라이스 3
title: "투자 > 코인 상세 > 배치 순서 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-29
revised: 2026-12-03
---

## Summary

코인 종목 상세의 블록 배치 순서를 정의한다.

본문은 `개요` · `일정` 알약 탭이고 오른쪽 고정 열에 `내 거래` 패널을 둔다(FE-REQ-049).

---

## Layout Explanation

### 개요 탭

| 순서 | 블록 |
|---|---|
| 1 | `차트` 패널 (틀리는 선 포함) |
| 2 | 한 장 패널 — 판단, 근거, 성적, 실패 사례, 해설 (FE-REQ-064) |

### 일정 탭

| 대상 | 표시 |
|---|---|
| 주요 사건 | 소유자에게만 탭이 생긴다 |

### 내 거래 열

| 순서 | 블록 |
|---|---|
| 1 | 주문 전 체크 |
| 2 | 내 계획 |
| 3 | 거래 기록 |
| 4 | 익절 플랜 (접힘) |

| Property | Value |
|---|---|
| 1280px 미만 | 열 대신 `내 거래` 탭 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-040 에서 나눔
