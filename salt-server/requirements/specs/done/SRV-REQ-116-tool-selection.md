---
id: SRV-REQ-116
split_from: SRV-REQ-059
feature: F008
area: backend
kind: FUNC
title: "코치 > 해설 에이전트 > 도구 고르기 기능 정의"
priority: medium
labels: [기능 정의, 코치]
created: 2026-11-18
revised: 2026-12-03
status: done
source: salt-forecast/requirements/specs/in-progress/FC-REQ-023-forecast-agent-tool-contract.md (FR-7 — "착수 시점에 서버 REQ 추가") · ADR-007 §1-2
---

## Summary

모델이 어느 도구를 어느 대상에 부를지 고르는 동작을 정의한다.

모델은 고른 목록을 JSON 으로 답하기만 하고, 도구는 서버가 부른다. 두 번 왕복하며 도구 호출은 합쳐서 4번까지다.

---

## Feature Description

### 한도

| 항목 | 값 |
|---|---|
| 왕복 | 2번까지. 첫 결과의 이웃을 보고 두 번째에 이웃의 문서나 반응을 부를 수 있다 |
| 도구 호출 | 합쳐서 4번까지 |
| 대상 | 이 종목과 앞 결과의 이웃 종목 |
| 프롬프트 판 | `agent-plan@2` |
| 출력 상한 | 400 토큰 |

- 모델에게 도구를 직접 쥐여 주지 않는다. 로컬 CLI 는 도구 없이 빈 폴더에서 돈다.
- 메뉴에 없는 사건 종류는 버린다.

---

### 고르기 실패

| 상황 | 결과 |
|---|---|
| 모델 실패, 못 읽는 답, 낸 호출을 전부 버림 | 정해 둔 한 바퀴를 돈다: 전망 카드, 이웃, 문서, 메뉴 첫 사건의 반응 |
| 빈 목록 | 부를 것이 없는 것으로 본다 |

- 고르기 호출은 해설과 같은 24시간 사용량 원장(`llm_usage`, 용도 `agent_plan`)과 같은 로컬 CLI 문을 쓴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 (SRV-REQ-059 에서 나눔)
- **2026-11-18**: 구현(`feat/fc-req-023-agent-tools`)과 A/B 후 완료. 켜지 않음
- **2026-11-18**: 신규. `FC-REQ-023` FR-7 의 서버 REQ
