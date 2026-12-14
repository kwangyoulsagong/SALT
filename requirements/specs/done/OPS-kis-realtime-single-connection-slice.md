---
id: OPS-kis-realtime-single-connection-slice
title: 루트 > 운영 > 국내 실시간 체결 접속 한 벌 슬라이스
labels: [슬라이스, 운영]
created: 2026-12-14
---

## Summary

맥이 깰 때 국내 실시간 체결 접속이 두 벌 열려 서로 끊던 것을 고치는 슬라이스를 정의한다.

서버는 접속 · 감시 · 재시도를 한 벌만 두고, 거부되면 간격을 늘리며, 장 마감 종료 뒤 아무것도 남기지 않는다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 서버 | 국내 실시간 체결 접속 한 벌 (SRV-REQ-260) |
| BFF · 프론트 | 바꾸지 않음 |
| 문서 | 국내 제목 백필 머지 뒤 실측 기록 (SRV-REQ-259) |

---

## Changelog

- **2026-12-14**: 처음 작성 · done. 검증 `requirements/reports/checklists/OPS-kis-realtime-single-connection.md`, 회고 `requirements/reports/retrospects/OPS-kis-realtime-single-connection.md`
