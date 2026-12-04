---
id: F004-judgment-feedback-slice
title: 루트 > 투자 > 종목 판단 피드백 슬라이스
labels: [슬라이스, 투자]
created: 2026-12-04
---

## Summary

종목 판단 아래 `도움됐어요` · `아니에요` 피드백을 서버 저장부터 화면까지 잇는 슬라이스를 정의한다.

서버는 판단 피드백(`verdict` · `reason`)을 받고 아니라고 할 때의 이유 목록을 정한다. BFF는 이유 목록을 화면용 경로로 열고, 화면은 판단 줄 맨 아래에 버튼과 이유 칩을 그린다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 서버 | 피드백 저장에 `verdict` · `reason`, 이유 목록 경로 (SRV-REQ-250) |
| BFF | 이유 목록 경로 · 뷰모델 (BFF-REQ-152) |
| 프론트 | 판단 피드백 줄 · 이유 칩, `@repo/core` 공용 타입 (FE-REQ-431) |

- 계약 변경이라 세 영역을 한 브랜치로 묶었다. 예전 `action` 만 보내는 저장도 그대로 받는다.

---

## Changelog

- **2026-12-04**: 처음 작성 · done. 검증 `requirements/reports/checklists/F004-judgment-feedback.md`, 회고 `requirements/reports/retrospects/F004-judgment-feedback.md`
