---
id: BFF-REQ-131
split_from: BFF-REQ-047
feature: F012
area: bff
kind: API
title: "저축 > 목표 만들기 · 넣기 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 저축]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-045-savings-goal-api.md
---

## Summary

목표를 만들고 돈을 넣고 나눠 넣는 API를 정의한다.

저장하면 갱신된 상세가 바로 돌아온다. 화면은 저장해 둔 이전 `scene.step`과 비교해 장면이 움직였는지 안다.

---

## API Specs

### POST /api/app/savings/goals

- 목표를 만든다.

**Response — 201**

목표 상세(`BFF-REQ-047`).

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

### POST /api/app/savings/goals/:id/deposits

- 목표에 돈을 넣는다.

**Path Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | string | 예 | 목표 id |

**Response — 201**

갱신된 목표 상세.

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

### POST /api/app/savings/deposits/split

- 여러 목표에 나눠 넣는다.

**Response — 201**

| 필드 | 타입 | 설명 |
|---|---|---|
| `splitGroupId` | string \| null | 묶음 id |
| `goals[]` | array | 갱신된 상세들 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. 서버의 저축 서비스(`/savings`)로 보낸다. 읽기와 미리 보기는 2초, 저장은 5초이고 저장은 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

- 모든 값은 서버 그대로다. 문장 대신 문구 키(`reason` 등)만 넘긴다. 응답은 `success` 감싸기 없이 서버 `data`를 그대로 돌려준다.

### 3. 조회 동작

- 계산하지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 예상 구간이나 놓친 달 계산 실패 | `degraded: true`와 `degradedReasons`, 계획대로 갈 때의 값 |
| 서버 실패 | 상태 코드 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 저축 화면 | 만들기와 넣기 |

### 6. 검증

- 서버 값을 바꾸지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 이 파일
- **2026-11-03**: FR-3 완료. `sceneStepBefore/After`는 만들지 않음
