---
id: SRV-REQ-268
feature: F017
area: backend
kind: FIX
title: "뉴스 > 공시 본문 > 갓 접수된 공시 기다리기 기능 정의"
priority: high
labels: [기능 정의, 뉴스, 결함]
created: 2026-12-21
status: done (2026-12-21)
source: requirements/specs/in-progress/collector-audit-slice.md
---

## Summary

갓 접수된 공시의 원문이 아직 없을 때의 동작을 정의한다.

접수 뒤 이틀 동안은 "파일 없음"을 준비 중으로 보고 다시 묻는다. 이틀 뒤에도 없으면 본문 없음으로 적는다.

---

## Feature Description

### 원문이 없다는 답(013 · 014)

| 접수 뒤 | 동작 |
|---|---|
| 이틀 안 | 기록하지 않는다. 처음 여섯 번은 5분마다, 그 뒤 한 시간마다 다시 |
| 이틀 지남 | 본문 없음으로 적고 다시 묻지 않는다 |

- IR · 실적 예고 문서도 같다. 기다리는 동안은 시도 횟수에 넣지 않는다
- 이미 버린 본문은 `scripts/recover-dart-bodies.ts <날짜> --apply` 로 되받는다. 알게 된 시각은 되받은 때다

---

## Changelog

- **2026-12-21**: 신규 — 접수 직후 014 를 영구로 적어 11-18 ~ 12-21 본문 228건(53종목)을 버림(11-17 반복 호출 수정이 만든 결함)
- 구현: `salt-server/src/news/domain/Dart.ts` · `salt-server/src/news/application/CollectDartDisclosures.ts` · `salt-server/src/news/application/CollectDartEarnings.ts` · `salt-server/src/news/application/__tests__/collectDartDisclosures.test.ts` · `salt-server/src/news/application/__tests__/collectDartEarnings.test.ts` · `salt-server/scripts/recover-dart-bodies.ts`
