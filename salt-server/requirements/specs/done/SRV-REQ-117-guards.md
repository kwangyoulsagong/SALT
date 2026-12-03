---
id: SRV-REQ-117
split_from: SRV-REQ-059
feature: F008
area: backend
kind: FUNC
title: "코치 > 해설 에이전트 > 문장 검증 · 대체 해설 기능 정의"
priority: medium
labels: [기능 정의, 코치]
created: 2026-11-18
revised: 2026-12-03
status: done
source: salt-forecast/requirements/specs/in-progress/FC-REQ-023-forecast-agent-tool-contract.md (FR-7 — "착수 시점에 서버 REQ 추가") · ADR-007 §1-2
---

## Summary

도구 결과로 쓴 해설 문장을 거르는 방법과 실패했을 때의 대체 동작을 정의한다.

문장은 기존 해설 작성기가 쓰고 기존 검증기가 거르며, 실패하면 기존 재료 해설이나 템플릿 문장이 나간다.

---

## Feature Description

### 작성과 검증

| 항목 | 동작 |
|---|---|
| 작성 | 도구 줄을 해설 입력에 넣고 로컬 CLI, Gemini 순서의 기존 작성기가 쓴다 |
| 검증 | 숫자 대조, 금지어, 명령형, 인용을 확인한다 |
| 숫자 | 도구 줄에 있는 숫자만 문장에 남는다. 제목 줄의 숫자는 뉴스 문장에만 쓴다 |
| 인용 | 도구 사실표(`tool-n`)에 있어야 한다 |
| 인용 순서 | 인용 상한 3 안에서, 글로 옮긴 사실이 숫자만 맞은 사실보다 먼저다 |

---

### 개인 금액

- 해설 입력, 고르기 요청, 도구 사실에는 보유 수량, 평균 단가, 손익이 없다.

---

### 실패와 비용 상한

| 상황 | 결과 |
|---|---|
| 호출 실패, 검증 탈락, 비용 상한 도달 | 기존 재료 해설이나 템플릿 문장을 낸다. 빈칸은 없다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4, FR-5, FR-6 (SRV-REQ-059 에서 나눔)
- **2026-11-18**: 구현(`feat/fc-req-023-agent-tools`)과 A/B 후 완료. 켜지 않음
- **2026-11-18**: 신규. `FC-REQ-023` FR-7 의 서버 REQ
