---
id: SRV-REQ-003
title: Investment Coach Server > 행동 코치
priority: medium
labels: [기능 정의, API 연동, API 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

사용자 거래 내역에서 반복 행동(과매매 · 패닉셀 · 추격매수)을 감지하는 `/api/behavior-coach` 계약을 정의한다.

판정은 저장하지 않고 요청 때 센다(`SRV-REQ-038` FR-13). 감지한 패턴에 맞는 규칙을 함께 준다.

## API Specs

### 행동 코치 조회

```
GET /api/behavior-coach
```

#### Response — 200

| 필드 | 설명 |
|---|---|
| `status` | `insufficient_data` \| `active` \| `stable` |
| `tags` | 감지한 패턴 |
| `warnings[]` | `id` · `title` · `message` · `severity` · `confidence` · `payload` · `factCode` · `params`. severity 내림차순 |
| `recommendedRules` | 태그에 맞춘 규칙 |
| `evidence` | `transactionCount` + `minimumRequired` 또는 `insightCount` |

## API Integration

### 1. 요청 조건

- `authMiddleware` 뒤. 조회는 사용자 `userId`로 거른다.
- `AnalyzeTradingBehavior`가 판정 창 안의 거래를 최대 200건 읽는다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 거래 3건 미만 | `insufficient_data` + 기록 습관 규칙, `minimumRequired: 3` |
| 감지 있음 | `active` |
| 감지 없음 | `stable` |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
  - 이전: 호출 시 `BehaviorAnalysisService.generateBehaviorAnalysis(userId)`를 실행하고, 활성 insight를 severity/createdAt 순으로 읽었다. 경고 필드는 insight id/title/summary/severity/confidence/payload
  - 이전 구현 위치: `salt-server/src/modules/behavior-coach/**`, `salt-server/src/modules/investment-insight/behavior-analysis.service.ts`
- **2026-10-29**: 전수 조사 — `SRV-REQ-038` FR-13 으로 대체. `behavior_analysis` 저장을 지웠고 `AnalyzeTradingBehavior` 가 저장 없이 측정만 한다. `modules/behavior-coach` 없음
