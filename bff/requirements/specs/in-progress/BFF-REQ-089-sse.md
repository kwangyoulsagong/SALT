---
id: BFF-REQ-089
split_from: BFF-REQ-006
area: bff
kind: ARCH
title: "공통 > BFF 스트리밍(SSE) 구조 정의"
priority: critical
labels: [구조 정의, sse]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

대화와 해설을 흘려보내는 SSE 규칙을 정의한다.

---

## Requirements

### 규칙

- 대화는 질문을 보낸 뒤 답변 스트림을 따로 연다.
- 추천 카드는 완성된 것을 한 번에 보낸다.
- 화면이 연결을 끊으면 서버 요청도 끊는다.
- 압축과 중간 버퍼링을 끄고 15초마다 `ping`을 보낸다.
- 다시 연결해도 같은 답을 새로 만들지 않는다.
- 동시 스트림 수에 상한을 둔다. 질문과 답변 원문은 로그에 남기지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-30~38 이 파일
- **2026-09-09**: 초판. 관련: `SRV-REQ-007` · `FE-REQ-008` · `BFF-REQ-007` · `027` · `046` · `ADR-002` · `ADR-012`
