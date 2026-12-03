---
id: F000-bff-lint-slice
title: 루트 > 공통 > BFF 린트 슬라이스
labels: [슬라이스, 루트]
created: 2026-12-03
---

## Summary

BFF에 린트를 들이는 슬라이스를 정의한다.

`npm run lint`가 BFF 소스 전체를 검사하고, 쓰지 않는 코드, 섞인 분기 반환, 컨트롤러와 라우터의 서버 직접 호출, 금액 기본값 `0`을 막는다. 영역 검증의 BFF 줄에 들어간다.

---

## 범위

| 영역 | 내용 |
|---|---|
| BFF | 린트 설정 · 기존 위반 정리 · 서버 직접 호출 3파일을 서비스로 (BFF-REQ-150), 금액 기본값 `0` 8곳은 to-do (BFF-REQ-151) |
| 프론트 | 바뀌지 않는다 |
| 서버 | 바뀌지 않는다 |

- 응답 모양과 상태 코드는 그대로다.

---

## Changelog

- **2026-12-03**: 처음 작성. 검증 `requirements/reports/checklists/F000-bff-lint.md`, 회고 `requirements/reports/retrospects/F000-bff-lint.md`
