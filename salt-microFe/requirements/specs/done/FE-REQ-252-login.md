---
id: FE-REQ-252
split_from: FE-REQ-071
feature: F019
area: frontend
kind: ARCH
title: 휴대폰 > 로그인 구조 정의
priority: high
labels: [구조 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "ADR-012"
---

## Summary

`/m/login` 의 구조를 정의한다.

제목 `로그인` 아래 셸과 같은 로그인 폼을 두고, 로그인하면 `/m/home` 으로 간다.

---

## Requirements

### 로그인

- 폼과 요청 계약은 `@repo/web-shared/layout/sign-in` 한 벌이다.
- 안내 문구는 `홈 화면에 추가한 앱에서는 한 번 더 로그인해요`.
- 쿠키 경로는 `/` 그대로다.
- 이미 로그인한 흔적이 있으면 `/m/login` 대신 `/m/home` 으로 보낸다.
- `/m` 과 `/m/` 도 `/m/home` 으로 보낸다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
