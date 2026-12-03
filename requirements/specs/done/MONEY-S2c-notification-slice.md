---
id: SLICE-MONEY-S2C-NOTIFICATION
title: "루트 > 알림 > 알림 서비스 이전 슬라이스"
priority: medium
labels: [슬라이스, 알림]
created: 2026-11-06
revised: 2026-12-03
status: done
---

## Summary

알림 서비스를 Kotlin 으로 옮기고 도메인별 설정을 두는 슬라이스를 정의한다.

알림은 켠 도메인에서만 오고 기본은 모두 꺼짐이다. 투자, 저축, 가계부가 이벤트로 알림을 만든다. 셸 `/settings` 에 알림 패널이 있다.

---

## 범위

### 설정

| 항목 | 내용 |
|---|---|
| 주인 | notification 서비스 |
| 꺼짐 | 받을 때 쌓지 않는다. 나중에 끄면 목록에서 뺀다 |
| 다시 켬 | 지난 이벤트를 되살리지 않는다 |
| BFF | `GET`, `PUT /api/app/me/notifications` |

### 이벤트

| 원천 | 내용 |
|---|---|
| 코치(Express) | 자기 아웃박스 표에 `coach.DecisionChanged` 를 쓰고 플랫폼 릴레이가 보낸다 |
| 저축 | 목표 도달 |
| 가계부 | `FixedCostIncreased`. 월 마감은 알리지 않는다 |

- 같은 원인의 2시간 억제와 금액 관문은 notification 이 맡고 BFF 가 한 번 더 거른다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: `SRV-REQ-048` FR-1~9, `DB-REQ-040` FR-1~6, `DB-REQ-036`, `SRV-REQ-044` FR-4, `BFF-REQ-046` FR-8, `FE-REQ-055` FR-5 · 6, 짝 `SRV-REQ-008` FR-20~25 · `SRV-REQ-009` · `DB-REQ-017` · `BFF-REQ-007` · `BFF-REQ-045` · `SRV-REQ-043` · `045` · `049`, `FE-REQ-030` FR-80 · 81 · 110, `RN-REQ-035` FR-4, `FEATURE-015` FR-4, F006, F015 범위는 이 파일. 관련 `SRV-REQ-049`
- **2026-11-06**: 알림 서비스 이전 완료
  - 연관 커밋: `9cee4715` `33e949e8` `2fa68f61` `f1a3c64c`
