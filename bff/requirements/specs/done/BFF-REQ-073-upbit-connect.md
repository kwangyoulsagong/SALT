---
id: BFF-REQ-073
split_from: BFF-REQ-036
feature: F000
area: bff
kind: CHORE
title: "공통 > BFF > 거래소 연결 시점 기능 정의"
priority: medium
labels: [기능 정의, bff]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

업비트 WebSocket을 여는 시점을 정의한다.

서버가 뜰 때가 아니라 첫 구독 때 연결한다.

---

## Feature Description

### 연결

| 상태 | 결과 |
|---|---|
| 첫 구독 | 연결을 열고 구독 중인 종목 전체를 보낸다 |
| 종목 추가 | 구독 중인 종목 전체를 다시 보낸다 |
| 연결이 끊김 | 다시 연결한다 |
| 닫은 뒤 | 다시 연결하지 않는다 |

- 업비트는 새 요청이 이전 구독을 대체하므로 늘 전체를 보낸다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 이 파일
- **2026-09-22**: 신설 · 구현
