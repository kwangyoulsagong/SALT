---
id: SRV-REQ-269
feature: F017
area: backend
kind: FIX
title: "뉴스 > 코인 태그 > 일반 낱말과 같은 상장명 기능 정의"
priority: high
labels: [기능 정의, 뉴스, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

상장명이 일반 낱말인 코인에 기사를 잇는 규칙을 정의한다.

"스테이블코인" · "밈코인" 기사는 STABLE · MEME2 에 잇지 않고, 괄호 표기만 잇는다.

---

## Feature Description

### 잇는 표기

| 제목 | 태그 |
|---|---|
| 원화 스테이블코인 사업 협력 | 없음 |
| 신규 밈코인, 시총 1조원 | 없음 |
| CVC캐피탈, 거래소 지분 인수 | 없음 |
| 스테이블(STABLE), 메인넷 업그레이드 | STABLE |

---

## Changelog

- **2026-12-21**: 신규 — 12-04 상장 뒤 일반 스테이블코인 기사가 전부 STABLE 로(사실 541건 중 534건이 무관)
- 구현: `salt-server/src/news/domain/CoinTags.ts` · `salt-server/src/news/domain/__tests__/coinTags.test.ts` · `salt-server/scripts/retag-generic-coins.ts`
