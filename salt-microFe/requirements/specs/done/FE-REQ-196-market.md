---
id: FE-REQ-196
split_from: FE-REQ-048
feature: F006
area: frontend
kind: UI
title: 홈 > 시장 카드 UI 정의
priority: high
labels: [UI 정의, 홈]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

홈 시장 카드의 UI를 정의한다.

지수와 코인 행에 이름, 흐름선, 가격, 등락률을 보인다. 제목은 `시장` 이고 `/investments` 로 가는 `더 보기` 가 있다.

---

## Layout Explanation

### 행

| Property | Value |
|---|---|
| 열 | 아이콘 36px · 이름 · 흐름선(64~140px) · 값 |
| Min Height | 52px |
| 아이콘 | 지수는 회색 원 + 차트 그림, 코인은 종목 아이콘 |
| 이름 | 13 / 20 600, 아래 `지수` 또는 코드 12 / 16 |
| 가격 | 13 / 20 600 |
| 등락률 | 12 / 16 600, `+0.00%` 형식, 오름 빨강 · 내림 파랑 |

---

### 비어 있음

| 상태 | 표시 |
|---|---|
| 못 읽음 · 항목 없음 | 캔들 그림 + `지금은 시세를 불러오지 못했어요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
