---
id: SRV-REQ-133
split_from: SRV-REQ-010
feature: F000
area: srv
kind: DATA
title: "플랫폼 > 꺼 둔 모듈 구조 정의"
priority: high
labels: [구조 정의, 플랫폼]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

꺼 둔 기능의 코드와 경로를 다루는 규칙을 정의한다.

경로 등록만 풀고 코드와 데이터 모델은 남긴다.

---

## Requirements

| 항목 | 요구 |
|---|---|
| 모듈 | `src/modules/` 의 `mission`, `feed`, `dashboard` 와 순위 컨트롤러를 옮기지 않고 둔다 |
| 경로 | 등록을 풀고 410. 목록은 `DORMANT_PATHS` 한 곳 |
| 되살리기 | 목록에서 빼고 라우트를 다시 건다 |
| 알림 생성 | 심리와 대량 체결 알림 생성 호출을 끊는다. 워커 파일은 남긴다 |
| 조회 | 심리와 대량 체결 조회는 유지한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20~26 이 파일
