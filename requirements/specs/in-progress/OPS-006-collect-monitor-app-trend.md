---
id: OPS-006-14
title: "운영 > 수집 모니터 > 추이 · 디자인 토큰 기능 정의"
priority: high
labels: [기능 정의, 운영]
created: 2026-12-07
revised: 2026-12-07
status: in-progress
---

## Summary

수집 모니터가 화면 그래프용 추이 칸을 모으고 디자인 토큰을 읽는 동작을 정의한다.

서버가 매분 이력에서 상태 수 · KIS 호출 · 수집기별 나이를 칸으로 모아 `GET /api/trend` 로 주고, 기동할 때 SALT 디자인 토큰 원본을 읽어 화면에 CSS 변수로 넣는다.

---

## Feature Description

### 추이 경로

| 항목 | 동작 |
|---|---|
| 경로 | `GET /api/trend?range=24h` · `range=7d`(그 밖은 24h) |
| 응답 | `states` 상태 수 칸 · `kis` KIS 칸 · `ages` 수집기별 24시간 나이 · `sleeps` 수면 구간 · `range` · `at` |

### 상태 수 칸

| 항목 | 동작 |
|---|---|
| 칸 | 24시간 10분 × 144 · 7일 1시간 × 168, 지금 칸이 끝 |
| 값 | 칸 안 **마지막 회차**의 상태를 센다(평균하지 않는다) — `crit` `warn` `unk` `ok` `rest` + `problems`(중단 + 지연 + 모름) |
| 멈춤 | 중단으로 센다 |
| 백필 | 세지 않는다(실시간 수집기만) |
| 회차 없는 칸 | `gap: true` — 0 으로 채우지 않는다 |

### KIS 칸

| 항목 | 동작 |
|---|---|
| 칸 | 24시간 30분 × 48 |
| 값 | 칸 안 KIS 10분 줄의 호출 · 한도 초과 합 |
| 줄 없는 칸 | `gap: true` |

### 나이 칸

| 항목 | 동작 |
|---|---|
| 대상 | 백필이 아닌 수집기 전부 |
| 값 | 24시간 10분 칸마다 마지막 회차의 데이터 나이(활동 분), 없으면 `null` |

### 디자인 토큰

| 항목 | 동작 |
|---|---|
| 원본 | `salt-microFe/packages/tokens` |
| 읽기 | 서버 기동 때 한 번 — 레포에 있는 esbuild 로 묶어 읽는다 |
| 넣기 | 화면 문서의 토큰 자리에 `:root{…}` CSS 변수(이름 · 대응은 OPS-006-04 토큰 표) |
| 못 읽음 | 화면 기본 변수로 그린다 · 서버 로그 `디자인 토큰 — 원본을 못 읽어 화면 기본값` |

---

## Changelog

- **2026-12-07**: 신규 — 대시보드 그래프 · 디자인 토큰 원본 읽기(사용자 "그래프 · 디자인 시스템 쓴 거 맞지")
- 구현: `ops/collect-monitor/src/trend.mjs` · `ops/collect-monitor/src/tokens.mjs` · `ops/collect-monitor/src/server.mjs` · `ops/collect-monitor/test/trend.test.mjs` · `ops/collect-monitor/test/tokens.test.mjs`
