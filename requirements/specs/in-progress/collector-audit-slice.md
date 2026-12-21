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
| robots 실패 하루 꺼짐 · 시험판 · 같은 기사 다른 종목 | SRV-REQ-273 |
| 못 받은 몫을 숨긴 실행 기록 · 주말 대조가 한 번도 안 돎 | SRV-REQ-274 |
| 예측 수집의 거짓 성공 · 기준 없는 작업 20개 | FC-REQ-068 |
| 깬 직후 유예 · 일부 멈춤 · 화면 시세 나이 | OPS-010 · BFF-REQ-157 |

### 결정

사용자가 판단을 맡겨 정했다(2026-12-21).

- 구글 뉴스 RSS(안내문 "개인 · 비상업 이용") — 초대제 · 무료인 동안 쓴다. **공개하거나 돈을 받기 전에 뺀다**
- STABLE · MEME2 에 잘못 붙은 사실 — 무관한 462건은 지우고 136건은 꼬리표만 뗀다

### 남은 것

| 항목 | 상태 |
|---|---|
| 실시간 체결 접속이 매시 정각 끊김 | 증권사 쪽으로 보임 — 고칠 자리 없음, 3~4초 안에 복구 |
| 추출이 끝난 뒤 이어진 제목의 종목 | 20일에 1건 — 두기로 |
| 장 시작 VI 의 풀린 시각 | 증권사가 최근 30건만 줌 — 화면은 5분 뒤 숨김 |

---

## Changelog

- **2026-12-21**: 신규
- 구현: `ops/collect-monitor/src/history.mjs` · `ops/collect-monitor/src/collect.mjs` · `ops/collect-monitor/collectors.json` · `ops/collect-monitor/sql/k15.sql` · `ops/collect-monitor/test/historySleeps.test.mjs` · `ops/collect-monitor/test/bffWorker.test.mjs`
