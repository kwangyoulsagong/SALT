---
title: "루트 > 운영 > 수집 모니터 경고 0 슬라이스"
priority: high
labels: [슬라이스, 운영]
created: 2026-12-18
status: in-progress
source: "사용자 2026-12-18 — '다 분석해줘 모니터링으로' → '문제 없게 다 만들어야돼'"
---

## Summary

2026-12-18 수집 모니터에 켜져 있던 경고 다섯(F3 · N6 · K13 · D2 · W1)을 원인에서 닫는 영역 REQ 묶음이다.

공통 원인은 맥 전원(12-11 18:17 ~ 12-14 08:28 꺼짐 · 12-17 16:04 덮개 닫힘 ~ 12-18 08:32)이고, 나머지는 만성 설정 · 원천 · 신호 부재다. 모니터 화면도 디자인 시스템으로 다시 만든다.

---

## 범위

| 경고 | 원인 | REQ |
|---|---|---|
| F3 판단 원장 12-12 빠짐 | 맥이 그날 내내 꺼짐 — 따라잡을 회차 없음 | FC-REQ-066 |
| N6 본문 덮임 90% | 잠든 동안 지난 벽시계 1시간 | OPS-008 |
| K13 KIS 초과 1.4 ~ 1.8% | 동시 2 만으로는 1% 위 | SRV-REQ-244 |
| D2 코인 회사 사정 결함 42 | 허용 매체 기사 365일 0건(수집 정상) | 서버 · BFF · 화면 원천 없음 단 · 새 원천 조사 |
| W1 BFF 시세 워커 `?` | 정상 신호가 없음 | BFF-REQ-153 · OPS-008 |
| 모니터 화면 | 바닐라 한 파일 | OPS-006 화면 정의 |
| D5 현재가 회차 건너뜀(머지 뒤 발견) | KIS 1.2초 간격 뒤 장 마감 전 회차가 1분을 넘김 — 15시 11번. 남은 몫은 마감 동시호가(체결이 없어 전 종목 조회) | SRV-REQ-265 |
| N6 다시 68%(12-21) | 21시간 수면 — 피드에서 밀려난 기사 | OPS-008 수면 중 놓침 |
| 웹 zone 재부팅마다 꺼짐 | launchd 에 없음 | OPS-002 웹 상시 |
| 디지털애셋 AI 금지(조사 중 발견) | 기사 하단 'AI학습 및 활용 금지' · 막아도 받기 · 추출이 계속되는 쿼리 | SRV-REQ-262 |
| D2 새 원천(사용자 결정 — 딥리서치 뒤) | 코인 none 41종목에 약관 · robots 가 허락한 원천이 없었다 — 국내 매체 넷 · 프로젝트 공식 원천 20곳(14종목) | SRV-REQ-263 · SRV-REQ-264 |

---

## Changelog

- **2026-12-18**: 신규
- **2026-12-24**: D5 마감 동시호가 절반씩(SRV-REQ-265)
- **2026-12-29**: D5 지수 · VI 를 현재가 회차에서 분리 · 장중 5분봉을 뒤로 · K3 생존 신호를 새 작업으로(SRV-REQ-265)
- 구현: `ops/salt.sh` · `ops/run-web.sh` · `ops/lib-web.sh` · `ops/lib-web.test.sh` · `salt-microFe/packages/eslint-plugin-fsd/layer-rules.cjs` · `ops/collect-monitor/sql/n2.sql` · `ops/collect-monitor/sql/n7.sql` · `ops/collect-monitor/collectors.json` · `ops/collect-monitor/sql/n6.sql` · `ops/ai-body-coverage.sql` · `ops/panel-cells.sql` · `ops/panel-cells.test.sh` · `ops/collect-monitor/src/logtail.mjs` · `ops/collect-monitor/src/collect.mjs` · `ops/collect-monitor/src/judge.mjs` · `ops/collect-monitor/test/judge.test.mjs` · `ops/collect-monitor/test/sqlShared.test.mjs` · `ops/collect-monitor/test/bffWorker.test.mjs` · `salt-server/src/news/domain/Outlets.ts` · `salt-server/src/news/domain/OfficialSources.ts` · `salt-server/src/news/application/CollectAiBodies.ts` · `salt-server/src/news/infrastructure/OfficialSourceClient.ts` · `salt-server/src/news/infrastructure/PrismaAiBodyStore.ts`
