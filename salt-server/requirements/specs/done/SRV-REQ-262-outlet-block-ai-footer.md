---
id: SRV-REQ-262
feature: F017
area: backend
kind: FIX
title: "뉴스 > AI 경로 매체 > 막은 매체 받기 · 추출 멈춤 기능 정의"
priority: high
labels: [기능 정의, 뉴스, 결함]
created: 2026-12-18
status: done (2026-12-18 — 디지털애셋 막음 · 사실 862 · 본문 27 지움)
source: requirements/specs/in-progress/monitor-all-green-slice.md
---

## Summary

AI 경로 매체를 막았을 때 그 매체의 받기 · 추출이 곧바로 멈추는 동작을 정의한다.

매체가 기사 하단에 AI 이용 금지를 적으면 약관 페이지와 상관없이 막는다. 막은 매체의 대기 본문은 받지 않고, 받아 둔 본문은 추출하지 않는다.

---

## Feature Description

### 막는 기준

| 원문 | 판정 |
|---|---|
| 이용약관 · 저작권 정책에 자동 수집 · AI 이용 금지 | `blocks` |
| 기사 하단 저작권 표기에 AI 학습 · 활용 금지 | `blocks` — `기사 하단 저작권 표기 — AI학습 및 활용 금지` |
| 일반 문구 `무단전재 및 재배포 금지` 만 | `ok` |

---

### 막은 뒤

| 단계 | 동작 |
|---|---|
| 받기 대기(`pending` · `failed`) | 지금 켜진 매체 행만 받는다 |
| 추출 대기 | 지금 켜진 매체 · DART 원문 행만 추출한다 |
| 이미 뽑은 사실 · 받아 둔 문단 | 사용자 결정으로 지운다(되돌림 없음) |

- 2026-12-18 디지털애셋: 사실 862건(54종목) · 받아 둔 본문 27건 삭제. 백업도 두지 않는다(사용자)

---

## Changelog

- **2026-12-18**: 신규 — 딥리서치에서 디지털애셋 기사 하단 "무단전재 및 재배포, AI학습 및 활용 금지" 발견(원문 idxno=45048 · 45050 확인). 받기 · 추출 쿼리가 켜짐을 보지 않던 구멍
- 구현: `salt-server/src/news/domain/Outlets.ts` · `salt-server/src/news/infrastructure/PrismaAiBodyStore.ts`
