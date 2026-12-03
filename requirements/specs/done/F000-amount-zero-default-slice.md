---
id: F000-amount-zero-default-slice
title: 루트 > 공통 > 금액 기본값 0 정리 슬라이스
labels: [슬라이스, 루트]
created: 2026-12-03
---

## Summary

서버가 금액을 주지 않을 때 BFF가 `0`으로 채우던 8곳을 정리하는 슬라이스를 정의한다.

BFF는 모르는 금액을 `null`로 내려주고, 적립 계획 화면은 금액 자리에 `-`를, 행동 거울은 `—`를 그린다. 적립 한도를 모르면 저장을 막는다.

---

## 범위

| 영역 | 내용 |
|---|---|
| BFF | 적립 계획 · 행동 거울 뷰모델 8곳 (BFF-REQ-151) |
| 프론트 | `@repo/core` 공용 타입 · 적립 계획 화면 · 적립 설정 · 행동 거울 줄 (BFF-REQ-151 스펙이 파일을 맡는다) |
| 서버 | 바뀌지 않는다 |

- 서버가 금액을 주는 지금은 화면이 그대로다.

---

## Changelog

- **2026-12-03**: 처음 작성. 검증 `requirements/reports/checklists/F000-amount-zero-default.md`, 회고 `requirements/reports/retrospects/F000-amount-zero-default.md`
