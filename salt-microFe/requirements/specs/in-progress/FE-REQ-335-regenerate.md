---
id: FE-REQ-335
split_from: FE-REQ-028
feature: F004
area: fe
kind: API
title: "투자 > 코치 리포트 > 재생성 API 연동 정의"
priority: critical
labels: [API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

리포트 재생성과 완료 확인의 API 연동을 정의한다.

재생성을 누르면 접수 뒤 2초마다 상태를 확인하고, 끝나면 리포트를 다시 불러온다.

---

## API Specs

### 재생성 요청

- 리포트를 새로 만들어 달라고 요청한다.

`POST /api/ai-coach/generate`

Request Body: `{}`

Response — 202

```json
{ "success": true, "data": { "requestId": "…", "requestedAt": "…" } }
```

Error

| 코드 | 경우 |
|---|---|
| 429 | 대기 시간. 본문 `retryAfterSeconds` 또는 `Retry-After` 헤더 |

### 생성 상태 조회

- 마지막 요청의 상태와 남은 대기 시간을 준다.

`GET /api/app/coach/generation-status`

Response — 200

| 필드 | 타입 | 설명 |
|---|---|---|
| `lastGeneratedAt` | string \| null | 마지막 생성 시각 |
| `lastRequest` | object \| null | `requestedAt`, `source`(`worker`\|`manual`), `status`(`running`\|`succeeded`\|`failed`) |
| `inProgress` | boolean | 생성 중 |
| `cooldownSeconds` | number | 대기 시간 |
| `retryAfterSeconds` | number | 남은 시간. 0이면 누를 수 있다 |

---

## API Integration

### 1. 요청 조건

| 항목 | 값 |
|---|---|
| 재생성 | 다시 시도 0회, 연달아 눌러도 한 번 |
| 상태 조회 | 로그인했을 때만, 다시 시도 0회, 유지 30초, 취소 신호 연결 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| 202 | 버튼 로딩, 확인 반복 시작 |
| 429 | 남은 시간 타이머. 오류 알림 없음 |
| 429에 남은 시간 없음 | 요청 실패 |
| `retryAfterSeconds > 0` | 1초마다 줄어드는 타이머 |

### 3. 조회 동작

| 항목 | 값 |
|---|---|
| 간격 | 2초 |
| 최대 | 15회 |
| 멈춤 | 성공, 실패, 화면 벗어남, 최대 횟수 |
| 백그라운드 탭 | 멈춘다 |
| 판정 | 내 요청 시각과 같은 기록이면 그 상태. 다른 기록이면 생성 중이 아닐 때 끝으로 본다 |
| 끝(성공 · 실패) | 리포트를 다시 불러온다 |
| 타이머 0 | 상태를 다시 확인한다 |

### 4. Empty / Error

| 상황 | 알림 종류 |
|---|---|
| 끝 | 완료 |
| 실패 | 실패 (이전 리포트 유지) |
| 15회 초과 | 시간 초과 |
| 요청 실패 | 요청 실패 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 코치 리포트 | 재생성 버튼 |

### 6. 검증

- 대기 시간 길이를 화면에 정해 두지 않는다. 서버 값만 쓴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20~27 · FR-60
