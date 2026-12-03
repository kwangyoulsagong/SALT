---
id: SRV-REQ-222
split_from: SRV-REQ-053
feature: F017
area: server
kind: FUNC
title: "코치 > 해설 스트림 API 정의"
priority: high
labels: [API 정의, 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

해설을 문장 단위로 흘려 주는 SSE API를 정의한다.

저장본이 있으면 한 번에 주고, 없으면 만들면서 검사를 지난 문장부터 보낸다.

---

## API Specs

### GET /api/coach/explain/stream

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 종목 |
| `mode` | `scalp` \| `long_term` | O | 모드 |

#### Response — 200 (`text/event-stream`)

| 이벤트 | 때 |
|---|---|
| `snapshot` | 지금 지문의 저장본이 있다. 한 번 |
| `sentence` | 검사를 지난 문장. 항목, 글, 출처 |
| `done` | 저장까지 끝남 |
| `fallback` | 만들지 못함. 서버 문장 |
| `error` | 그 밖의 오류 |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 로그인하지 않았다 |

---

## API Integration

### 1. 요청 조건

- 하루 시도 상한, 로컬 CLI 동시 제한, 검사기는 배치와 같다.

### 2. 조회 동작

- 같은 종목, 모드, 지문을 동시에 열면 생성은 하나고 모두 받는다. 늦게 붙으면 앞 문장부터 받는다.
- 모두 떠나도 생성은 끝까지 가서 저장한다.
- 15초마다 연결 유지 신호를 보낸다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-9 이 파일
