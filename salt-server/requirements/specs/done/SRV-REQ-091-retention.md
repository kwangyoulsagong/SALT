---
id: SRV-REQ-091
split_from: SRV-REQ-030
feature: F006
area: srv
kind: DATA
title: "코치 > 대화 > 보관과 삭제 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

대화의 보관 한도, 멈춘 답 정리, 삭제 동작을 정의한다.

대화는 질문 100개 또는 90일까지 보관하고, 질문할 때마다 그보다 오래된 메시지를 지운다.

---

## Feature Description

### 보관

| 항목 | 동작 |
|---|---|
| 한도 | 최근 질문 100개, 90일 |
| 지우는 때 | 질문을 저장한 직후. 실패해도 질문은 그대로 |
| 지우는 단위 | 질문과 답이 갈라지지 않는다 |
| 화면 안내 | 메시지 목록 응답의 `keep: { questions: 100, days: 90 }` |

### 정리와 삭제

| 항목 | 동작 |
|---|---|
| 멈춘 답 | 메시지 목록을 읽을 때 60초 넘은 `streaming`을 `failed`로 바꾼다 |
| 사용자 삭제 | `DELETE /conversations/:id` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-030` 첫 파일의 대응 줄 참고
