---
id: SRV-REQ-003
title: Investment Coach Server > 행동 코치
priority: medium
labels: [기능 정의, API 연동, API 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

거래 내역에서 과매매, 급하게 팔기, 따라 사기 같은 반복 행동을 찾아주는 API를 정의한다.

결과는 저장하지 않고 요청할 때 계산한다(`SRV-REQ-038` FR-13). 찾은 행동에 맞는 규칙도 함께 알려준다.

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

- 로그인한 사용자의 거래만 읽는다.
- 정해진 기간 안의 거래를 최대 200건까지 본다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 거래 3건 미만 | `insufficient_data` + 기록 습관 규칙, `minimumRequired: 3` |
| 감지 있음 | `active` |
| 감지 없음 | `stable` |

## Changelog

- 구현: `AnalyzeTradingBehavior`, `authMiddleware`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
  - 이전: 호출 시 `BehaviorAnalysisService.generateBehaviorAnalysis(userId)`를 실행하고, 활성 insight를 severity/createdAt 순으로 읽었다. 경고 필드는 insight id/title/summary/severity/confidence/payload
  - 이전 구현 위치: `salt-server/src/modules/behavior-coach/**`, `salt-server/src/modules/investment-insight/behavior-analysis.service.ts`
- **2026-10-29**: 전수 조사 — `SRV-REQ-038` FR-13 으로 대체. `behavior_analysis` 저장을 지웠고 `AnalyzeTradingBehavior` 가 저장 없이 측정만 한다. `modules/behavior-coach` 없음
