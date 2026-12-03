---
id: FE-REQ-098
split_from: FE-REQ-005
title: 디자인 시스템 > BottomSheet > 열고 닫기 기능 정의
priority: high
labels: [기능 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`BottomSheet` 의 동작을 정의한다.

열리면 초점을 안에 가두고 뒤 화면 스크롤을 잠근다.

---

## Feature Description

### 열고 닫기

| 항목 | 동작 |
|---|---|
| 열림 | 아래에서 올라온다. 초점을 시트 안에 둔다 |
| 닫기 | 배경 누름, Esc |
| 닫힌 뒤 | 초점을 돌려준다 |
| 닫는 중 | 내려가며 사라진다 |
| 줄인 모션 | 움직임 없음 |
| 제목이 없음 | 이름 `바텀 시트` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
