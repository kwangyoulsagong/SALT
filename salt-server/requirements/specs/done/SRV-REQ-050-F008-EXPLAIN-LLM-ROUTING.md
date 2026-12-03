---
id: SRV-REQ-050
feature: F008
area: server
kind: FUNC
title: "코치 > 해설 > 다듬기 공급자 선택 기능 정의"
priority: medium
labels: [기능 정의, 코치]
created: 2026-11-02
revised: 2026-12-03
source: "pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md FR-45 · FR-69"
---

## Summary

해설 문장을 다듬는 공급자를 고르는 동작을 정의한다.

서버에 로컬 CLI(Claude Code, Codex)가 있으면 해설 스냅샷 배치가 그것을 쓰고, 없거나 쉬는 중이거나 바쁘면 Gemini를 쓴다. 해설의 바닥은 템플릿 문장이다.

---

## Feature Description

### 공급자

| 값 | 설명 |
|---|---|
| `local_claude` | Claude Code CLI |
| `local_codex` | Codex CLI |
| `gemini` | Gemini API |
| 없음 | 템플릿만 |

### 로컬 CLI 감지

| 항목 | 동작 |
|---|---|
| 시점 | 서버가 뜰 때 한 번 |
| 설정 | `COACH_LLM_LOCAL=auto|claude|codex|off`, 기본 `auto` |
| `auto` | PATH에서 `claude`, `codex` 순서로 찾는다. `--version`이 5초 안에 0으로 끝나면 사용 가능 |
| 로그 | 버전과 경로 한 줄. 계정과 토큰은 남기지 않는다 |

### 고르기

| 상황 | 공급자 |
|---|---|
| 로컬 CLI가 있고 쉬지 않으며 바쁘지 않음 | 로컬 CLI |
| 그 밖 | Gemini |
| `COACH_EXPLAIN_LLM=off` | 템플릿만 |

- 해설은 사용자와 무관한 공용 문장 하나를 만든다.

### 실패 처리

| 상황 | 동작 |
|---|---|
| 로컬 CLI 실패, 시간 초과, 응답 모양 불일치 | 같은 요청을 Gemini로 한 번 |
| Gemini도 실패 | 템플릿 |
| 로컬 CLI가 연속 3번 실패 | 10분 동안 고르지 않고 로그 한 줄 |

- 동시 실행 수, 연속 실패, 쉬기 상태는 오늘 등락 한 줄 작성과 함께 쓴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3, FR-7 이 파일 · FR-5, FR-6, FR-12 `SRV-REQ-050-02` · FR-8, FR-10, FR-13, FR-14 `SRV-REQ-050-03` · FR-9, FR-11 `SRV-REQ-050-04` · 은퇴 FR-4
  - 관련: `ADR-011`, `BFF-REQ-050`, `FE-REQ-059`, `OPS-001`, `OPS-002`, `SRV-REQ-025`, `SRV-REQ-037`, `SRV-REQ-049`
- **2026-11-18**: `SRV-REQ-060` 짝
- **2026-11-12**: F016 단계 D
- **2026-11-11**: F017 v2 단계 3 정리 / F017 v2 단계 3
- **2026-11-10**: F018 로그인 없이 시세 보기
- **2026-11-02**: 구현 / 작성
