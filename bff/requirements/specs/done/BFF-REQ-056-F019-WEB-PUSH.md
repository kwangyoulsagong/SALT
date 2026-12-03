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

웹 푸시 경로 셋(`/api/app/me/push`: 설정 · 이 기기 구독 넣기 · 빼기)을 정의한다.

## API Specs

### 설정 (FR-1)

```
GET /api/app/me/push
```

- `{ enabled, publicKey }`. 공개키 문자열이 있을 때만 켜짐, 꺼지면 키 `null`(`toPushConfig`). `no-store`.

### 구독 넣기 (FR-2)

```
PUT /api/app/me/push/subscription
```

- 브라우저 `toJSON()`에서 `endpoint` · `keys.p256dh` · `keys.auth`만 넘긴다. 값 판정은 서버(400 그대로). 204.

### 구독 빼기 (FR-3)

```
DELETE /api/app/me/push/subscription
```

- body `{ endpoint }`. 204.

## API Integration

### 1. 요청 조건

- 라우팅 표(`config/server-routes.json`)는 그대로다. `/notifications` 줄이 `/notifications/push/*`를 platform으로 보낸다.

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
- **2026-11-21**: 신규 · done(`feat/f019-s4-web-push`) — 시험 3(설정 경계 6 · 본문 고르기 · 경로 1:1) · 설치 Chrome → BFF → Kotlin → FCM 확인. 루트 `F019-s4-web-push-slice.md`
