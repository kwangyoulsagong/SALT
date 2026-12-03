---
id: DB-REQ-099
split_from: DB-REQ-022
feature: F006
area: db
kind: FUNC
title: "코치 > 대화 추천 카드와 보관 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

대화 속 추천 카드의 저장, 메시지 수, 오래된 대화 삭제를 정의한다.

카드는 완성된 것만 복사해 두어 원래 추천이 바뀌어도 지난 대화는 그대로다.

---

## Feature Description

### 추천 카드

| 항목 | 동작 |
|---|---|
| 저장과 전송 | 다 만든 뒤 한 번에. 이벤트 `message.card` |
| 담는 값 | `renderable`, `blockedReason`, `signalTrackRecord`, `failureCases` |
| 근거 부족 | 내용 없이 이유와 판단 시각만. `renderable: false`, `failureCases` 는 빈 목록 |
| 원래 추천이 바뀌거나 지워짐 | 복사한 카드는 그대로 |

### 메시지 수

| 항목 | 동작 |
|---|---|
| `messageCount`, `lastMessageAt` | 질문을 저장할 때 함께 갱신 |
| 대화 삭제 | 메시지도 함께 삭제 |

### 오래된 대화 삭제

| 항목 | 동작 |
|---|---|
| 조건 | 사람마다 정한 보관 한도를 넘을 때 |
| 만드는 중인 답변 | 지우지 않는다 |
| 빈 대화 | 지우고 수를 다시 센다 |
| 반복 실행 | 결과가 같다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10~14, FR-30~32, FR-85 이 파일
