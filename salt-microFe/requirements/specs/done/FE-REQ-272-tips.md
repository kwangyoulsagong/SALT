---
id: FE-REQ-272
split_from: FE-REQ-076
feature: F000
area: frontend
kind: UI
title: "금융 팁 > 데스크톱 카드 판 UI 정의"
priority: high
labels: [UI 정의, 금융 팁]
created: 2026-11-20
revised: 2026-12-03
---

## Summary

금융 팁 목록, 글, 맞힌 카드의 카드 배치 UI를 정의한다.

회색 판 위에 목록과 글을 흰 카드로 놓는다.

---

## Layout Explanation

### 화면별 배치

| 화면 | 배치 |
|------|------|
| 목록 | 카드 하나, 폭 968 |
| 글 | 뒤로 가기, 제목, 요약은 판 위. 확인 필요 안내부터 바뀐 것까지 카드 하나 |
| 맞힌 카드 | 모음 카드 안에 정보 상자 격자 |

- 글 안의 메타, 맞혀 보기, 내 숫자는 정보 상자로 놓는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-076 에서 나눔
