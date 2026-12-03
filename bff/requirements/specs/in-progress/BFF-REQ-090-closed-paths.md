---
id: BFF-REQ-090
split_from: BFF-REQ-006
area: bff
kind: ARCH
title: "공통 > 닫은 경로 · 고정 값 구조 정의"
priority: critical
labels: [구조 정의, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

쓰지 않는 API를 닫는 방법과 고정한 값을 정의한다.

---

## Requirements

### 닫은 API

| 항목 | 값 |
|---|---|
| 쓰지 않는 API | 410으로 답한다 |
| 알림 | 알림 서비스의 것을 옮긴다 |
| 회원 가입 경로 | 없다. 계정은 초대 코드로만 만든다 |
| 차트 기간 | `minute` · `day` · `week` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-40~44 이 파일
- **2026-10-29**: 폐기 항목 표시, in-progress
