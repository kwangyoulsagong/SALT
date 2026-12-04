---
name: pipeline
description: "SALT Server plan → orchestrate → validate → deliver → retrospect 순서로 작업을 진행한다"
argument-hint: <요구사항 파일명 또는 자유 텍스트>
---

# SALT Server 파이프라인

아래 순서로 진행한다.

1. `plan`: 요구사항을 API/DB/worker 영향 중심으로 분해한다.
2. `orchestrate`: 관련 rule을 읽고 구현한다.
3. `validate`: **묻지 않고** 루트 `.claude/rules/validate-procedure.md` 1 → 2 → 3(기계 검사 → 실데이터 · 그 응답을 받는 화면 → 버그 검증)을 결함 0 인 회차까지 돈다. 명령 · 정적 점검은 `validate` 스킬, 체크리스트 행은 그 문서 §4(done 검사 7번이 센다).
4. `deliver`: 변경 요약, 검증 결과, 잔여 리스크를 정리한다.
5. `retrospect`: 기술부채와 규칙 보완점을 남긴다.

각 단계에서 `salt-server/CLAUDE.md`와 `.claude/rules/**`를 우선 적용한다.
