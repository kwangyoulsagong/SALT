---
id: FE-REQ-339
split_from: FE-REQ-028
feature: F004
area: fe
kind: API
title: "투자 > 코치 추천 > 피드백 API 연동 정의"
priority: critical
labels: [API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

추천 피드백의 API 연동을 정의한다.

추천에 대한 의견과 이유 코드를 보내고 화면을 먼저 바꾼다.

---

## API Specs

### 피드백 저장

`POST /api/app/ai-coach/feedback`

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `reasonCode` | string | Y | 이유 코드 |

---

## API Integration

### 1. 요청 조건

| 항목 | 값 |
|---|---|
| 다시 시도 | 0회 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| 누름 | 먼저 바꾼다 |
| 성공 | 판단의 피드백 값을 갱신 |
| 실패 | 되돌린다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-30~33
