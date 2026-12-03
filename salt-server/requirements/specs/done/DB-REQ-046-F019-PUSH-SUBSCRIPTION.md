---
id: DB-REQ-046
feature: F019
area: database
kind: SCHEMA
title: "알림 > 웹 푸시 > 기기 구독 표 스키마 정의"
priority: high
labels: [스키마 정의, 알림]
created: 2026-11-21
revised: 2026-12-03
status: done
source: "`SRV-REQ-062` 짝 — F019 순서 4"
---

## Summary

웹 푸시를 받을 기기를 담는 `notification.push_subscription` 표를 정의한다.

기기와 브라우저 하나가 주소(`endpoint`) 한 행이다. 같은 기기에 다른 사람이 로그인하면 주인이 바뀐다.

---

## Data Definition

### push_subscription

표 주석은 `record: 알림 받을 기기`다.

| 칼럼 | 타입 | 내용 |
|---|---|---|
| `endpoint` | varchar(1024), 기본 키 | 기기 주소 |
| `user_id` | varchar(128), 필수 | 사용자 |
| `p256dh` | varchar(128), 필수 | 암호 키 |
| `auth` | varchar(64), 필수 | 인증 값 |
| `created_at` | timestamptz | 등록 시각 |
| `last_seen_at` | timestamptz | 앱이 열릴 때마다 갱신 |

- 인덱스: `push_subscription_user_idx (user_id)`
- 다른 스키마와 조인하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2, FR-3 `DB-REQ-046-02`
- **2026-11-21**: 신규 · done
