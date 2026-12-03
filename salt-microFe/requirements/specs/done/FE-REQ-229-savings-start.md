---
id: FE-REQ-229
split_from: FE-REQ-060
feature: F012 · F013 · F014
area: frontend
kind: UI
title: 저축 > 첫 목표 만들기 안내 UI 정의
priority: high
labels: [UI 정의, 돈 관리]
created: 2026-11-04
revised: 2026-12-03
---

## Summary

목표가 없을 때의 `/goals` UI를 정의한다.

템플릿 타일과 회색 예시 목표를 보인다.

---

## Layout Explanation

### 안내

| 항목 | 값 |
|---|---|
| 제목 | `어떤 돈을 모을까요?` |
| 설명 | `고르면 금액과 기한으로 매달 넣을 돈을 계산해 드려요. 계산은 서버가 해요.` |
| 타일 | 서버 템플릿, 누르면 `/goals/new?template=<key>` |
| 예시 | `목표를 만들면 이렇게 보여요`, `예시`, `목표 하나` `목표 둘` |

---

### 타일 설명

| 템플릿 | 문구 |
|---|---|
| wedding | `식 · 예물 · 신혼 살림` |
| housing | `보증금 · 이사 · 계약금` |
| first_car | `차값 · 등록 · 보험` |
| travel | `항공 · 숙소 · 여행 경비` |
| emergency | `갑자기 필요한 돈` |
| childbirth | `출산 · 육아 준비` |
| other | `이름을 직접 정해요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
