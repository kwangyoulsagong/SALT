---
id: SRV-REQ-221
split_from: SRV-REQ-053
feature: F017
area: server
kind: FUNC
title: "코치 > 해설 저장본 만들기와 읽기 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

해설을 미리 만들어 저장하고 네 단계로 읽는 동작을 정의한다.

저장된 해설이 늘 보이고, 없으면 사실 문장을 보여 빈 곳이 없다.

---

## Feature Description

### 사실표

| 항목 | 동작 |
|---|---|
| 담는 것 | 관측, 성적, 실패 사례, 같은 날 사실, 태그. 각각 id |
| 빼는 것 | 점검과 같은 날 사실의 숫자. 같은 화면의 다른 항목이 보인다 |

### 만들기 배치

| 항목 | 동작 |
|---|---|
| 주기 | 10분마다 5분 지난 때. 최대 12건 |
| 순서 | 최근 본 종목 먼저, 추적 종목 × 두 모드 |
| 대상 | 지문이 바뀐 종목만 |
| 공급자 | 로컬 CLI, 대체 Gemini, 템플릿 |
| 저장 조건 | 검사를 지난 LLM 문장이 하나 이상 |
| 실패 | 쓰지 않고 이전 성공본 유지 |
| 지문 | 판정, 관측이 문턱 어느 쪽인가, 꼬리표, 맨 위 뉴스 3, 거래일, 규칙, 프롬프트, 검증기 판. 가격과 RSI 소수점은 뺀다 |

### 읽기 네 단

| 순서 | 상태 | 결과 |
|---|---|---|
| 1 | 최신 AI | 그 해설 |
| 2 | 이전 AI | 그 해설과 `generatedAt`. 같은 방향, 판단 기간 안, 지금 검증기를 지난 글만 |
| 3 | 사실 문장 | `tier: template`. AI 표시 없음 |
| 4 | 없음 | `tier: none`. `특이 소식 없음` 과 판정 근거 |

- 해설은 판단 꼬리표로 막지 않는다. `facts_unavailable` 하나만 있다.
- 시장 층은 사람마다 같다. LLM 입력에 보유와 금액은 넣지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 이 파일
