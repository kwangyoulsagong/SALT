---
id: BFF-REQ-036
feature: F000
area: bff
kind: CHORE
title: "공통 > BFF > 서버 오류 전달 기능 정의"
priority: medium
labels: [기능 정의, bff]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

서버 오류를 화면에 옮기는 동작을 정의한다.

서버가 4xx로 거절하면 상태와 본문 값을 그대로 돌려주고, 오류 변환은 한 곳에서만 한다.

---

## Feature Description

### 오류 전달

| 상태 | 결과 |
|---|---|
| 서버 4xx | 상태, `code`, `message`, `errors`, `Retry-After`를 그대로 |
| 서버 응답 시간 초과 | 504 `UPSTREAM_TIMEOUT` |
| 서버 5xx, 연결 실패 | 500. 운영에서는 `message`가 `Internal server error` |

- 컨트롤러는 오류를 넘기기만 하고 직접 상태를 정하지 않는다.
- 예: 토큰이 만료되면 화면은 500이 아니라 401을 받는다.

### 대신 부르기

| 항목 | 동작 |
|---|---|
| 뉴스 · 초대 요청의 대기 시간 | 10초 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 이 파일 · FR-4 · 5 BFF-REQ-036-02 · FR-6 BFF-REQ-036-03
- **2026-09-22**: 신설 · 구현
