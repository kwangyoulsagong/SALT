---
id: SLICE-F004-BFF-COACH-REPORT
title: "루트 > 투자 > 코치 리포트 BFF 슬라이스"
priority: high
labels: [슬라이스, 투자]
created: 2026-09-23
revised: 2026-12-03
---

## Summary

코치 리포트, 생성 상태, 재생성 응답을 BFF 가 전달하는 슬라이스를 정의한다.

BFF 는 `/api/app/coach/report` 와 `/api/app/coach/generation-status` 를 갖고, 재생성의 202 와 쿨다운 429 를 본문까지 전달한다.

---

## 범위

### 전달 규칙 (BFF-REQ-023, BFF-REQ-025)

| 상황 | 결과 |
|---|---|
| 서버 4xx | 상태와 본문을 그대로 올린다. 401 이어야 화면의 토큰 갱신이 돈다 |
| 서버 5xx, 시간 초과, 계약 깨짐 | 200 `{ status: unavailable }` |
| 계약이 깨진 필드 | `degradedFields` 에 담는다 |
| 서버의 `recommendation: null` | 추천 없음이다. 결측으로 세지 않는다 |
| 막힌 추천 | 사유와 표본 수만 남기고 종목은 싣지 않는다 |
| 재생성 | `generate` 제한 시간 1초, 202 |
| 쿨다운 | 429 와 `retryAfterSeconds` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: `BFF-REQ-023` FR-1~6 · 10~14 · 20~24 · 30~32 · 40 · 41 · 60~63 · 103, `BFF-REQ-025` FR-3 · 4 · 6 관련 범위는 모두 이 파일
- **2026-09-23**: BFF 코치 리포트 계약. `FE-REQ-026`, `DB-REQ-017` 관련, F004
  - 연관 커밋: `21704c6` `c00d6a9` `9045d81`
