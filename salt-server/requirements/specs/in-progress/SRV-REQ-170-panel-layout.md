---
id: SRV-REQ-170
split_from: SRV-REQ-029
feature: F006
area: srv
kind: API
title: "코치 > PC 패널 배치 > 조회 · 저장 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

PC 코치 화면에서 옮긴 패널 배치를 읽고 저장하는 API 를 정의한다.

서버는 배치 트리의 모양을 보지 않고 객체인지와 크기만 확인한다.

---

## API Specs

### GET /api/coach/panel-layout

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `surface` | `pc` | 아니오 | 기본 `pc` |

#### Response — 200

```json
{ "surface": "pc", "tree": null, "updatedAt": null }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `tree` | object \| null | 저장한 것이 없으면 `null` |
| `updatedAt` | string \| null | |

---

### PUT /api/coach/panel-layout

- 분당 60번까지.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `surface` | `pc` | 아니오 | |
| `tree` | object | 예 | 압축 JSON 으로 16KB 까지 |

#### Response — 204

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `tree` 가 객체가 아니거나 JSON 이 깨졌다 |
| 413 | 트리가 16KB 를 넘거나 본문이 100kb 를 넘는다 |
| 429 | 분당 한도 초과 |

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 저장 | 사용자와 `surface` 마다 한 행 (DB-REQ-064) |
| 처음 | `tree: null` 이면 화면의 기본 배치를 쓴다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀. 응답 모양은 지금 코드 기준
  - FR: FR-30 (SRV-REQ-029 에서 나눔)
- **2026-11-19**: 구현. 본문 오류를 500 대신 413, 400 으로
