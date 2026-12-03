---
id: SRV-REQ-118
split_from: SRV-REQ-059
feature: F008
area: backend
kind: FUNC
title: "코치 > 해설 에이전트 > A/B 측정 · 켜기 판정 기능 정의"
priority: medium
labels: [기능 정의, 코치]
created: 2026-11-18
revised: 2026-12-03
status: done
source: salt-forecast/requirements/specs/in-progress/FC-REQ-023-forecast-agent-tool-contract.md (FR-7 — "착수 시점에 서버 REQ 추가") · ADR-007 §1-2
---

## Summary

에이전트 해설이 기존 해설보다 나은지 재는 방법과 켜는 조건을 정의한다.

저장하지 않고 두 해설을 만들어 평가지로 비교한다. 측정 결과 도구가 해설을 낫게 하지 않아 에이전트는 켜지 않는다.

---

## Feature Description

### 측정

| 항목 | 동작 |
|---|---|
| 실행 | `npm run explain:agent-ab`. 결과를 저장하지 않는다 |
| 평가지 | 템플릿 대 에이전트, 운영 해설 대 에이전트 두 가지 |
| 평가 | 독립 평가자 셋의 다수결 |
| 화면과 BFF | 바뀌는 것이 없다 |

---

### 켜기 조건

| 항목 | 내용 |
|---|---|
| 조건 | 측정에서 이긴 경우에만, 소유자에게만 켠다. 전망 카드 숫자가 소유자 전용이기 때문이다 |
| 현재 | 켜지 않는다 |

| 비교 | 결과 (에이전트 : 상대) |
|---|---|
| 템플릿 대비 | 20 : 0 |
| 운영 해설 대비 | 14 : 5 |
| 도구 줄만 같고 도구 사실이 없는 대조군 대비 | 6 : 10 (같음 4) |

- 측정 경로는 남겨 둔다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-7, FR-8 (SRV-REQ-059 에서 나눔)
- **2026-11-18**: 구현(`feat/fc-req-023-agent-tools`)과 A/B 후 완료. 켜지 않음
- **2026-11-18**: 신규. `FC-REQ-023` FR-7 의 서버 REQ
