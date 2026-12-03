---
id: SRV-REQ-062
feature: F019
area: backend
kind: API
title: "알림 > 웹 푸시 > 설정 조회 · 기기 구독 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 알림]
created: 2026-11-21
revised: 2026-12-03
status: done
source: "`F019-mobile-pwa-global-plan.md` 순서 4 · `FEATURE-019` FR-12 · `ADR-012` 푸시 행"
---

## Summary

휴대폰 웹이 웹 푸시를 켜고 끌 때 부르는 API 를 정의한다.

서버가 켜져 있는지와 공개키를 조회하고, 이 기기의 구독을 등록하거나 해제한다. 기기 하나에 구독 한 행이고 사람 하나에 10대까지 둔다.

---

## API Specs

응답은 모두 `{ "success": true, "message": "success", "data": … }` 모양이다. 아래 예시는 `data` 만 적는다. 세 API 모두 로그인한 사용자만 부른다.

### GET /api/notifications/push/config

- 푸시가 켜져 있는지와 서버 공개키를 돌려준다.

#### Response — 200

```json
{ "enabled": true, "publicKey": "BPx…(base64url)" }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `enabled` | boolean | 서버 푸시가 켜져 있는가. 기본 `false` |
| `publicKey` | string \| null | 브라우저가 구독할 때 쓰는 VAPID 공개키. 꺼져 있으면 `null` |

---

### PUT /api/notifications/push/subscription

- 이 기기의 구독을 등록한다. 다시 불러도 행은 하나다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `endpoint` | string | 예 | 푸시 서비스 주소. 1024자까지 |
| `keys.p256dh` | string | 예 | 받는 쪽 공개키. base64url, 풀면 65바이트이고 첫 바이트가 `0x04`. 128자까지 |
| `keys.auth` | string | 예 | 받는 쪽 인증 비밀. base64url, 풀면 16바이트. 64자까지 |

`endpoint` 는 아래를 모두 만족해야 한다.

| 조건 | 값 |
|---|---|
| 프로토콜 | `https` |
| 호스트 | `fcm.googleapis.com` · `push.services.mozilla.com` · `push.apple.com` · `notify.windows.com` 과 그 하위 도메인 |
| 포트 | 적지 않는다 |
| 사용자 정보 | 없다 |

#### Response — 200

```json
true
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 `Validation error` | 필수 값이 비었거나 길이를 넘는다 |
| 400 `PUSH_SUBSCRIPTION_INVALID` | 주소가 허용 조건에 맞지 않거나 키 모양이 틀리다 |
| 401 | 로그인하지 않았다 |
| 503 `PUSH_DISABLED` | 서버 푸시가 꺼져 있다 |

---

### DELETE /api/notifications/push/subscription

- 이 기기의 구독을 해제한다. 본인 것만 지우고, 없어도 성공이다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `endpoint` | string | 예 | 지울 구독 주소. 1024자까지 |

#### Response — 200

```json
true
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 `Validation error` | `endpoint` 가 비었거나 길이를 넘는다 |
| 401 | 로그인하지 않았다 |

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 순서 | 설정 조회에서 `enabled` 가 `true` 일 때만 브라우저 구독을 만들고 등록한다 |
| 본문 | 브라우저 구독의 `toJSON()` 값을 그대로 보낸다 |
| 대조 | 앱이 열릴 때마다 같은 등록 요청을 다시 보낸다 (FE-REQ-078) |
| 알림 종류별 켬/끔 | 기기 구독이 아니라 `/api/notifications/prefs` 설정을 따른다 (SRV-REQ-048). 끈 종류는 알림 행이 생기지 않아 푸시도 없다 |

### 2. 조회 동작

| 상황 | 결과 |
|---|---|
| 같은 `endpoint` 를 다시 등록 | 행은 하나이고 키와 마지막 접속 시각이 바뀐다 |
| 같은 `endpoint` 를 다른 사용자가 등록 | 구독의 주인이 그 사용자로 바뀐다 |
| 11번째 기기 등록 | 가장 오래 안 연 기기를 뺀다 |
| 내 데이터 내보내기 | 주소와 시각만 담고 키 두 개는 뺀다 |
| 계정 삭제 | 구독을 지운다 |

### 3. 배치

| 위치 | 내용 |
|---|---|
| 서비스 | `salt-platform` 의 `notification` (SRV-REQ-048) |
| 저장 | `notification.push_subscription` (DB-REQ-046) |
| 설정 | `salt.notification.push.*`. 기본은 꺼짐 |
| 켜는 조건 | 공개키, 비밀키, subject, 공개 주소가 모두 있어야 서버가 뜬다. 키 두 개가 짝이 아니어도 뜨지 않는다 |
| 키 만들기 | `node ops/vapid-keys.mjs` |

### 4. 검증

| 항목 | 기준 |
|---|---|
| 허용 밖 주소 | `localhost`, 메타데이터 IP, `http`, 포트 지정, 접미를 흉내 낸 호스트는 400 |
| 실제 왕복 | 브라우저 구독 → 저축 목표 도달 → 보내기 회차 → FCM → 서비스 워커가 알림 한 장을 띄운다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-4, FR-5 이 파일 · FR-2, FR-3, FR-6 SRV-REQ-062-02
- **2026-11-26**: S4a 에서 시험 컨테이너 설정만 바뀜. 동작 변경 없음
- **2026-11-21**: 신규, 구현 완료(`feat/f019-s4-web-push`). 짝 `DB-REQ-046` · `BFF-REQ-056` · `FE-REQ-078`
