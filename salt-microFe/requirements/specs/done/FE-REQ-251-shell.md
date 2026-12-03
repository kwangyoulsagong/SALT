---
id: FE-REQ-251
split_from: FE-REQ-071
feature: F019
area: frontend
kind: ARCH
title: 휴대폰 > 틀 구조 정의
priority: high
labels: [구조 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "ADR-012"
---

## Summary

휴대폰 화면의 공통 틀을 정의한다.

아래 탭 넷(`홈` `저축` `가계부` `투자`)과 안전 영역을 가진 틀이다.

---

## Requirements

### 틀

- 하단 탭 넷은 데스크톱과 같은 탭 목록을 쓴다. `/m/coach` 는 `투자` 탭에 속한다.
- `env(safe-area-inset-*)`, `100dvh`, `overscroll-behavior-y: none`.
- 입력 글자는 16px 이상, 글자는 `appType` 토큰만 쓴다.
- 탭 이동은 같은 zone 안 이동이라 문서를 다시 받지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
