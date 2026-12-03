---
id: FE-REQ-084
split_from: FE-REQ-005
title: 디자인 시스템 > NumberText > 표기 기능 정의
priority: high
labels: [기능 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`NumberText` 의 부호와 색 규칙을 정의한다.

부호 문자와 색을 함께 써서 오르내림을 보인다.

---

## Feature Description

### 부호와 색

| 항목 | 동작 |
|---|---|
| `signed` | 양수 `+`, 음수 `−`, 0은 부호 없음 |
| `signed` 아님 | 음수에만 `−` |
| 톤 `auto` | 양수 up, 음수 down, 0 neutral |
| 숫자 값 | 절댓값을 `ko-KR` 천 단위로 쓴다 |
| 문자열 값 | 앞 부호만 떼고 그대로 쓴다 |
| `animate` | 숫자 값이 바뀌면 굴려서 바꾼다 |

- 예: `signed` 로 -1200 이면 `−1,200`.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
