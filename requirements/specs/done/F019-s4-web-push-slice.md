---
id: F019-S4-WEB-PUSH
title: 모바일 > 웹 푸시 슬라이스
created: 2026-11-21
labels: [슬라이스, 모바일]
revised: 2026-12-03
---

## Summary

휴대폰 설치 앱의 웹 푸시를 서버, DB, BFF, 프론트에 걸쳐 다루는 슬라이스를 정의한다.

`/m` 홈의 알림 영역에서 이 기기 알림을 켜면, 서버가 10초 회차로 새 알림을 종류별 고정 문장 한 줄로 보낸다.

---

## 범위

### 영역별 몫

| 영역 | 내용 |
|---|---|
| 서버(`notification`) | 구독 넣기와 빼기, 설정, 보내기 회차, RFC 8291 암호, VAPID(RFC 8292) |
| DB | `push_subscription`, `notification.pushed_at` |
| BFF | `/api/app/me/push`, `/push/subscription` PUT, DELETE |
| 프론트 | 홈 알림 영역, 서비스 워커 `push` 와 `notificationclick`, 열 때 구독 대조, 켜짐 판정 |
| 운영 | `ops/vapid-keys.mjs`, 설정 `PUSH_ENABLED=true` |

### 규칙

| 항목 | 동작 |
|---|---|
| 켜짐 | 도메인 알림이 켜져 있고 이 기기가 구독 중일 때 |
| 문장 | 종류별 고정 한 줄. 종목이나 목표 이름을 싣지 않고 주소는 탭까지 |
| 보내기 | 표시를 먼저 남기고 보낸다. 많아야 한 번. 30분 지난 알림은 보내지 않는다 |
| 구독 주소 | 알려진 푸시 서비스의 https 주소만, 포트 없음 |
| 암호 | 라이브러리 없이 JDK 로 구현하고 시험 벡터로 확인 |
| 대상 | 설치한 앱에서만 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: SRV-REQ-062, DB-REQ-046, BFF-REQ-056, FE-REQ-078, FEATURE-019 FR-12 는 이 파일
- **2026-11-21**: 슬라이스 작성. 버그 검증에서 8건 수정
