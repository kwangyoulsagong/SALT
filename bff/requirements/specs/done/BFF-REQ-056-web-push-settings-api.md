---
id: BFF-REQ-056
feature: F019
area: bff
kind: API
title: "설정 > 알림 > 웹 푸시 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 알림]
created: 2026-11-21
revised: 2026-12-03
status: done
source: "`SRV-REQ-062` 짝 — F019 순서 4"
---

## Summary

설정 화면에서 이 기기의 웹 푸시 알림을 켜고 끄는 API를 정의한다.

푸시를 쓸 수 있는지와 공개 키를 읽고, 브라우저 구독을 서버에 넣거나 뺀다.

---

## API Specs

### GET /api/app/me/push

- 웹 푸시 설정을 읽는다. 로그인이 필요하다. `Cache-Control: no-store`.

**Response — 200**

```json
{ "enabled": true, "publicKey": "BPf..." }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `enabled` | boolean | 서버가 켰고 공개 키 문자열이 있을 때만 `true` |
| `publicKey` | string \| null | 꺼지면 `null` |

### PUT /api/app/me/push/subscription

- 이 기기의 구독을 넣는다. 앱이 열릴 때마다 대조용으로도 부른다.

**Request Body**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `endpoint` | string | 예 | 브라우저 구독 주소 |
| `keys.p256dh` | string | 예 | 구독 키 |
| `keys.auth` | string | 예 | 구독 키 |

**Response — 204**

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 서버의 형식 거절 |
| 503 | 서버에서 푸시가 꺼짐 |

### DELETE /api/app/me/push/subscription

- 이 기기의 구독을 뺀다.

**Request Body**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `endpoint` | string | 예 | 구독 주소 |

**Response — 204**

---

## API Integration

### 1. 요청 조건

- 서버 `/notifications/push/*`를 부른다. `/notifications` 경로 설정에 따라 Kotlin 서버로 간다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 브라우저 구독의 다른 값(`expirationTime` 등) | 버린다 |
| 주소 형식과 허용 목록 | 서버가 판정한다 |

### 3. 조회 동작

- 다시 시도하지 않는다.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 4xx · 503 | 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 설정 알림 | 이 기기 알림 켜기와 끄기 |

### 6. 검증

- 설치한 Chrome에서 BFF, Kotlin 서버, FCM까지 확인했다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 이 파일
- **2026-11-21**: 신규, done(`feat/f019-s4-web-push`). 짝: `SRV-REQ-062`
