---
id: FE-REQ-059
area: frontend
kind: UI
title: "종목 해설 카드 > 다듬은 AI 안내 문구 UI 정의 — 로컬 Claude · 로컬 Codex · Gemini · 근거 문장만 (F008)"
priority: low
labels: [UI 정의, 코치]
created: 2026-11-02
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-050-F008-EXPLAIN-LLM-ROUTING.md
---

## Summary

종목 해설 카드에서 해설을 어느 AI 로 다듬었는지 알려 주는 문구를 정의한다.

다듬는 AI 가 요청마다 달라져서(`SRV-REQ-050`) 같은 종목 해설도 날마다 말투가 다르다. 사용자가 그 이유를 알 수 있게, 새 영역이나 배지를 만들지 않고 지금 있는 교체 알림 · 템플릿 안내 문구를 AI 별로 골라 보여 준다.

---

## Layout Explanation

### 교체 알림 문구 (FR-1 · FR-2)

해설을 AI 문장으로 바꿨을 때 보이는 알림 줄이다. 위치와 모양은 지금 알림 줄 그대로다.

| 다듬은 AI | 문구 |
|---|---|
| 로컬 Claude (`local_claude`) | `검사를 통과한 Claude 문장으로 바꿨어요.` |
| 로컬 Codex (`local_codex`) | `검사를 통과한 Codex 문장으로 바꿨어요.` |
| Gemini (`gemini`) | 지금 문구 그대로 |
| 알 수 없음 (옛 서버라 값이 없음) | 지금 문구 그대로 |
| 템플릿 최종 (`provider: null`) | 지금 템플릿 안내 그대로 |

### 한 문장씩 보여 준 경우 (FR-5)

AI 문장을 통째로 바꾼 것이 아니라 한 문장씩 검사하며 흘려 보여 준 경우(`SRV-REQ-050` FR-13)다.

| 상황 | 문구 |
|---|---|
| 끝까지 보여 줌 | `Claude 문장을 한 문장씩 검사해 보여 드렸어요.` |
| 검사에 걸린 문장이 있음 | 위 문구 뒤에 `검사에 걸린 문장 N개는 뺐어요.` |
| 중간에 끊김 | 보여 준 문장을 "규칙 기반"으로 바꾸지 않고, 위와 같은 AI 검사 문구로 마무리한다 |

### 스크린리더 (FR-4)

화면과 같은 문구를 읽는다(알림 영역 그대로).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 확인: 이 문구들은 지금 코드에 없다. 해설 칸(`explain-symbol`)이 2026-11-13 삭제되고 해설은 한 장 패널 안 상자(`FE-REQ-064` FR-10)로 옮겨졌다
- **2026-11-10**: F017 v2 단계 1(`f7ce96dc`) — 해설 문구 `judgmentBlocked` 삭제(판단이 해설을 막지 않음)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`)에서 이 REQ 가 걸렸다 — 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 2개(경로 이동 내용 무변경 2 · 수정 0 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- **2026-11-02**: 완료 — FR-5 추가(진짜 스트리밍 · 끊긴 스트림 정산). 실스택 화면(임시 사용자, 3100)에서 흘린 Claude 문장 · 끝 문구 확인
  - 구현: 공급자는 `polish:active` 단계에서 미리 받는다 — 스트림이 `done` 없이 끊겨도(2026-11-02 실측: 맥 잠자기) `llm_checked` 로 정산
  - 구현: AI 이름은 메시지 상수 한 곳(`messages.ts`, `explain-symbol` `EXPLAIN_MESSAGES`) — 컴포넌트에 문자열 0 (FR-3)
  - 확인: Playwright route 로 `provider` 셋 · `null` · 칸 없음 재생 — 문구 다섯 가지 + 끊긴 스트림 1(FR-5)
  - 확인: `pnpm check-types` · `pnpm lint` · `pnpm --filter web build` · 레이어 훅. 체크리스트 `salt-microFe/requirements/reports/checklists/FE-REQ-059.md`
  - 계약: `BFF-REQ-050` FR-3(타입) · `FE-REQ-038` FR-7(해설 카드)
  - 우선순위: FR-1~5 모두 Must
- **2026-11-02**: 작성 — `SRV-REQ-050` 짝
