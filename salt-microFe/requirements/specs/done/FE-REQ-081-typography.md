---
id: FE-REQ-081
split_from: FE-REQ-005
title: 디자인 시스템 > 토큰 > 글자 UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`@repo/ui` 글자 토큰의 UI를 정의한다.

크기와 줄 높이를 한 쌍으로 묶은 `typography.t1~t8` 을 쓰고, 서체는 기기에 있는 시스템 서체다.

---

## Layout Explanation

### 크기 단계

| 토큰 | 크기 / 줄 높이 | 쓰는 곳 |
|---|---|---|
| `t1` | 30 / 40 | 총자산 · 현재가 (화면당 1개) |
| `t2` | 26 / 35 | 큰 금액 |
| `t3` | 22 / 31 | 섹션 대표 숫자 |
| `t4` | 20 / 29 | 화면 제목 |
| `t5` | 17 / 25.5 | 묶음 제목 · 강조 본문 |
| `t6` | 15 / 22.5 | 목록 행 본문 |
| `t7` | 13 / 19.5 | 보조 글자 |
| `t8` | 11 / 16.5 | 배지 · 캡션 |

---

### 서체 · 숫자 · 자간

| Property | Value |
|---|---|
| 서체 | `-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif` |
| 웹 글꼴 | 받지 않는다 |
| 숫자 | `numeric.tabular` (`tabular-nums`) |
| 큰 숫자 자간 | `letterSpacings.tightest` -0.03em |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
