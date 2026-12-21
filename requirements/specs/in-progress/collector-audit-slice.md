---
title: "루트 > 운영 > 수집기 전수 조사 슬라이스"
priority: high
labels: [슬라이스, 운영]
created: 2026-12-21
status: in-progress
source: "사용자 2026-12-21 — '버그나 파이프라인 다했는지 · 딥리서치 · 수집기에서'"
---

## Summary

모니터가 정상이라고 하는 수집기 속을 코드 · 데이터 · 로그로 대조해 찾은 결함을 닫는 영역 REQ 묶음이다.

뉴스 · 국내 주식 · 코인과 예측과 모니터 세 갈래로 나눠 봤다.

---

## 범위

| 결함 | REQ |
|---|---|
| 갓 접수된 공시 본문 228건 버림 | SRV-REQ-268 |
| 뒤쪽 182종목 일봉 12-16 에 멈춤 | SRV-REQ-266 |
| 발동 중 서킷브레이커 · 장 시작 VI 저장 거절 | SRV-REQ-267 |
| 스테이블코인 기사가 STABLE 로 | SRV-REQ-269 |
| 만들다 만 5분봉 | SRV-REQ-270 |
| 인사이트 워커 원장 밖 · 놓친 회차 두 번 · 뉴스 겹침 | SRV-REQ-271 |
| 업비트 소켓 43시간 얼어붙음 | BFF-REQ-155 |
| 꺼짐으로 가린 원장 누락 | FC-REQ-067 |
| 모니터가 가린 고장 | OPS-009 |
| 유니버스에서 빠진 종목이 몇 주 전 가격 | SRV-REQ-272 · BFF-REQ-156 · FE-REQ-434 |

### 결정

사용자가 판단을 맡겨 정했다(2026-12-21).

- 구글 뉴스 RSS(안내문 "개인 · 비상업 이용") — 초대제 · 무료인 동안 쓴다. **공개하거나 돈을 받기 전에 뺀다**
- STABLE · MEME2 에 잘못 붙은 사실 — 무관한 462건은 지우고 136건은 꼬리표만 뗀다

### 남은 것

| 결함 | 상태 |
|---|---|
| 실시간 체결 접속이 매시 정각 끊김 | 원인 모름 |
| robots 확인 한 번 실패로 매체 24시간 꺼짐 · 시험판 릴리스 사실 · 같은 주소 다른 종목 | 고치기 전 |
| 모니터 유예 · 일부 종목 · 일부 매체 실패 | 고치기 전 |

---

## Changelog

- **2026-12-21**: 신규
- 구현: `ops/collect-monitor/src/history.mjs` · `ops/collect-monitor/src/collect.mjs` · `ops/collect-monitor/collectors.json` · `ops/collect-monitor/sql/k15.sql` · `ops/collect-monitor/test/historySleeps.test.mjs` · `ops/collect-monitor/test/bffWorker.test.mjs`
