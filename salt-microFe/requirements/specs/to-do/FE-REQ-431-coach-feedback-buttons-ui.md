---
id: FE-REQ-431
feature: F004
area: frontend
kind: UI
title: "투자 > 종목 상세 > 판단 피드백 UI 정의"
priority: medium
labels: [UI 정의, 투자]
created: 2026-12-03
---

## Summary

종목 판단 아래에 두는 피드백 버튼의 UI를 정의한다.

판단 문장 아래 한 줄에 `도움됐어요` · `아니에요` 두 버튼을 두고, `아니에요`를 누르면 이유를 고르는 칩이 아래에 펼쳐진다. 저장 API는 이미 있다(`POST /api/ai-coach/feedback`).

---

## Layout Explanation

### 피드백 줄

| Property | Value |
|---|---|
| 위치 | 종목 판단 영역 맨 아래 |
| Direction | Horizontal |
| Gap | `space.sm` |
| 버튼 | `도움됐어요`, `아니에요` |

### 이유 칩

| Property | Value |
|---|---|
| 표시 | `아니에요`를 누른 뒤 |
| 항목 | 서버가 받는 이유 코드만큼 |
| Gap | `space.sm`, 좁으면 줄바꿈 |

### 상태

| 상태 | 표시 |
|---|---|
| 보내는 중 | 버튼 비활성 |
| 보냄 | 고른 버튼을 선택 모양으로, `의견을 남겼어요` |
| 실패 | `의견을 남기지 못했어요`, 다시 누를 수 있음 |
| 로그인 안 함 | 줄을 그리지 않음 |

---

## Changelog

- **2026-12-03**: 번호를 바꿈. 처음 매긴 `FE-REQ-427`은 이미 다른 스펙이 쓰고 있었다
- **2026-12-03**: 새로 씀. 스펙 재작성 중 코드와 대조해 확인한 빈 곳
  - 관련 문서: `FE-REQ-027` · `FE-REQ-028` · `SRV-REQ-025`
