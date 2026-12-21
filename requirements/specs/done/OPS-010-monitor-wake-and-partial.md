---
id: OPS-010
title: "루트 > 운영 > 수집 모니터 > 깬 직후 유예 · 일부 멈춤 기능 정의"
priority: high
labels: [기능 정의, 운영, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

수집 모니터가 깬 직후에도 진짜 고장을 낮추지 않고, 일부만 멈춘 수집도 보이게 하는 판정을 정의한다.

---

## Feature Description

### 깬 직후 10분 유예

| 나쁨의 까닭 | 결과 |
|---|---|
| 깬 뒤에 문턱을 넘음 · 깨면 줄어드는 밀림 | 중단은 지연, 지연은 쉼 |
| 잠들기 전부터 고장 · 잠과 무관한 결함(3종 · LLM · 패널 · 토큰) | 그대로 |

- 깬 직후 알림은 묶되 20분을 넘겨 쥐지 않는다

### 일부 멈춤

| 줄 | 가장 새 것보다 | 지연 | 중단 |
|---|---|---|---|
| C1 코인 시세 | 10분 뒤처짐 | 10 | 150 |
| C2 코인 5분봉 | 15분 뒤처짐 | 5 | 25 |
| C4 코인 일봉 | 하루 뒤처짐 | 3 | — |
| K1 국내 현재가 | 15분 뒤처짐 | 5 | — |

- F2: 일부 항목만 실패한 원천은 정상으로 두고 이름을 적는다
- N4: 본문을 받은 공시만 센다. 없음 건수를 따로 적는다

### 화면 실시간 시세(W2)

| 상태 | 결과 |
|---|---|
| 보는 화면 없음 | 정상 |
| 마지막 시세 2분 이상 | 지연 |
| 10분 이상 | 중단 |

---

## Changelog

- **2026-12-21**: 신규 — 모니터가 못 보던 자리
- 구현: `ops/collect-monitor/src/judge.mjs` · `ops/collect-monitor/src/collect.mjs` · `ops/collect-monitor/src/logtail.mjs` · `ops/collect-monitor/collectors.json` · `ops/collect-monitor/sql/c1.sql` · `ops/collect-monitor/sql/c2.sql` · `ops/collect-monitor/sql/c4.sql` · `ops/collect-monitor/sql/k1.sql` · `ops/collect-monitor/sql/n4.sql` · `ops/collect-monitor/test/blindSpots.test.mjs` · `ops/collect-monitor/test/judge.test.mjs`
