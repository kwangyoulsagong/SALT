---
id: BFF-REQ-027
feature: F006
area: bff
kind: FUNC
title: "투자 > 코치 대화 > 답 스트림 기능 정의"
priority: critical
labels: [기능 정의, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

질문을 보내고 답을 받는 동안의 BFF 동작을 정의한다.

답은 서버 문장이 한 조각씩 흘러오고, 추천 카드는 한 번에 온다.

---

## Feature Description

### 중계

| 항목 | 동작 |
|---|---|
| 이벤트 | `message.start` · `message.delta` · `message.card` · `message.done` · `message.error` |
| 카드 | 한 이벤트로 통과. 깨졌거나 3종이 빈 카드는 버린다 |
| `message.done` | `intent`, `source`(`rule` · `llm`), `links`, `gaps`, `replayed` |
| `Last-Event-ID` | 숫자 4자리까지 서버로 전달 |
| `ping` | 15초 |

---

### 끊김과 상한

| 상황 | 결과 |
|---|---|
| 화면이 연결을 끊음 | 서버 요청도 끊는다 |
| 서버가 30초 조용함 | 끊는다 |
| 동시 스트림 40개 초과 | 429 `COACH_STREAM_LIMIT` |
| 스트림 중 실패 | `message.error` `LLM_ERROR` |

- 압축과 버퍼링을 끈다. 본문은 로그에 남기지 않는다. BFF는 문구를 만들지 않는다.

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 코치 대화 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 · FR-6~12 이 파일 · FR-5 남음(AI 사용 전) · FR-40~43 · FR-50~52 · FR-113 BFF-REQ-113 · FR-70~73 BFF-REQ-114 · FR-80~85 BFF-REQ-115 · FR-90~93 BFF-REQ-116 · FR-60~66 이 파일들 · FR-20~30 · FR-100~104 · FR-110~112 은 만들지 않음
- **2026-11-26**: 답 스트림에 이번 주 적립 계획 헤더(S4a)
- **2026-11-19**: 틀린 커서 400(FR-113), 패널 배치, `plan` 링크
- **2026-11-18**: 대화 중계, 카드, 포지션, 거래, 알림 구현
- **2026-09-21**: 포지션, 거래, 알림 추가(`ADR-002`)
- **2026-09-09**: 초판. 관련: `BFF-REQ-006` · `028`~`030` · `SRV-REQ-029`
- 홈 블록, 설정 조립, 3단계 온보딩은 만들지 않는다(`BFF-REQ-046`)
