---
id: SRV-REQ-030
feature: F006
area: srv
kind: DATA
title: "코치 > 대화 > 답 스트림 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 대화의 답을 만들고 보내는 서버 동작을 정의한다.

질문을 저장한 뒤 답 스트림을 열면 서버 규칙 문장을 만들어 문장, 카드, 끝 순서로 보낸다. LLM은 부르지 않는다.

---

## Feature Description

### 순서

| 단계 | 동작 |
|---|---|
| 질문 | 질문과 답 자리를 저장하고 바로 답한다 |
| 스트림 | `message.start`, 문장마다 `message.delta`, 있으면 `message.card` 한 번, 마지막에 `message.done` |
| 저장 | 답과 상태를 한 번의 UPDATE로 저장한다. `status = 'streaming'`일 때만 쓴다 |

### 상태

| 상태 | 결과 |
|---|---|
| 이미 완료 | 저장된 답을 다시 보낸다 |
| 실패 | `message.error` |
| 60초 넘게 `streaming` | `LLM_TIMEOUT`으로 실패 처리 |
| 겹친 스트림 | 먼저 저장한 답 하나를 보낸다 |
| 재연결(`Last-Event-ID`) | 받은 다음 문장부터 보낸다 |

### 제한

| 항목 | 값 |
|---|---|
| 사용자당 동시 스트림 | 4개. 넘으면 429 |
| 연결 종료 | 스트림 자리를 놓는다. BFF가 중단을 서버까지 전한다 |
| 남의 메시지, 없는 메시지 | 404 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-12, FR-18, FR-20, FR-21, FR-23, FR-33 이 파일 · FR-40~45 `SRV-REQ-030-02` · FR-70, FR-72 `SRV-REQ-030-03` · FR-80~85, FR-87 `SRV-REQ-030-04` · 구조 FR-4, FR-5 · 범위 이동 FR-10~11, FR-13~17(`SRV-REQ-028`), FR-71(`DB-REQ-021` FR-11), FR-73(`OPS-001`) · 대체 FR-2, FR-3, FR-22, FR-24, FR-30~32, FR-50~56, FR-60~63, FR-86
  - 관련: `BFF-REQ-046`, `FE-REQ-055`, `FE-REQ-069`, `FEATURE-015`, `SRV-REQ-026`, `SRV-REQ-048`
- **2026-11-19**: 정리 · done
- **2026-10-29**: 전수 조사
- **2026-09-21**: ADR-002 머리 배너
