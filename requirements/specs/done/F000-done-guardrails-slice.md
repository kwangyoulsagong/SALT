---
id: F000-done-guardrails-slice
title: 루트 > done 전 검사 슬라이스
labels: [슬라이스, 루트]
created: 2026-11-04
revised: 2026-12-03
---

## Summary

작업을 done 으로 옮기기 전에 돌리는 검사의 슬라이스를 정의한다.

검사 스크립트가 문서 누락과 금지 표기를 세어 하나라도 있으면 실패로 끝난다. 기계로 셀 수 없는 항목은 짧은 체크리스트로 본다 (DEV-001).

---

## 범위

### 기계 검사

| 대상 | 검사 |
|---|---|
| 주인 REQ | 바뀐 코드 파일과 `.sh`, `.json`, `.yml` 의 REQ 에 스펙, 체크리스트, 회고가 있고 같이 고쳐졌는지 |
| done 으로 옮긴 영역 스펙 | 체크리스트와 회고가 있는지 |
| 루트 슬라이스 | 영역 스펙을 고쳤으면 슬라이스 문서와 그 체크리스트, 회고가 있는지 |
| 마스터 인덱스 | 영역 스펙을 고쳤으면 같이 고쳤는지 |
| 규칙 문서 | 200줄 이내인지 |
| 외부 서비스 이름 | 더한 줄과 커밋 메시지에 없는지 |

- 외부 서비스 이름 목록은 저장소에 두지 않는다. 공용 git 디렉터리의 파일이나 `SALT_REFERENCE_BRANDS` 환경 변수에서 읽는다.
- 기준 브랜치는 `main` 이고 `--base <ref>` 로 바꾼다.

### lint

| 영역 | 막는 것 |
|---|---|
| 서버 | DB 오류 코드로 흐름을 가르는 코드(비교, `switch`, 목록 포함 검사) |
| 웹 | 렌더 중 토큰, 현재 시각, 난수, 브라우저 저장소 읽기 |
| 웹 | `"use client"` 파일의 열거 값을 서버 컴포넌트가 읽는 코드 |

- 브라우저에서만 그려지는 자리는 이유를 적은 예외 주석을 둔다.

### 결정

| 항목 | 값 |
|---|---|
| 검사를 부르는 곳 | 영역별 deliver 단계 |
| CI | 두지 않는다 |
| 코드 리뷰 스킬 | 쓰지 않는다 |
| 프론트 판단 상수 lint | 두지 않는다. 이름만으로 입력 길이 같은 상수와 갈리지 않아 체크리스트로 본다 |

---

## Changelog

- **2026-12-07**: 주인 REQ 스펙 찾기 — 스펙을 나눈 뒤(12-03) 같은 접두사 파일이 여럿이라 알파벳 첫 파일을 주인으로 집었다(OPS-006 → `…-backfill-progress.md`, id OPS-006-03). frontmatter `id:` 가 그 REQ 인 파일을 먼저 집는다
- 구현: `scripts/check-done.mjs`(1번 `findSpec`)
- **2026-12-04**: 구현 뒤 검증을 전 영역 같은 절차로 — 기계 검사, 실데이터와 실화면, 버그 검증을 결함 0 까지 돈다. 서버와 BFF 도 그 응답을 받는 화면과 휴대폰까지 본다. done 전 검사 7번이 프론트 말고 BFF, 서버, 예측 REQ 체크리스트의 행도 센다. 서버 REQ 하나가 서버 검증 스킬만 돌고 끝나 사용자가 물은 뒤에야 화면과 버그 검증을 했다
- 구현: `.claude/rules/validate-procedure.md` · `scripts/validate-rows.mjs` · `scripts/validate-rows.test.mjs` · `scripts/check-done.mjs`(7번) · `.claude/rules/done-checklist.md` · `CLAUDE.md` · `salt-server/.claude/skills/pipeline/SKILL.md` · `salt-server/.claude/skills/validate/SKILL.md` · `salt-server/.claude/skills/deliver/SKILL.md` · `bff/.claude/skills/pipeline/SKILL.md` · `bff/.claude/skills/validate/SKILL.md` · `bff/.claude/skills/deliver/SKILL.md` · `salt-forecast/.claude/skills/pipeline/SKILL.md` · `salt-microFe/.claude/skills/pipeline/SKILL.md` · `salt-microFe/.claude/skills/validate/SKILL.md`
- **2026-12-04**: done 전 검사 7번 — done 으로 옮긴 프론트 REQ 체크리스트에 validate 스킬 행(로딩 · 실패 · 로그아웃 · 폭 다섯 · 휴대폰 둘 · main 대조 · 범위 밖)이 결과나 사유와 함께 있어야 통과한다. 스킬로 넣은 바로 다음 REQ 에서 행을 대조하지 않고 끝내 넷이 빠졌다
- 구현: `scripts/validate-rows.mjs` · `scripts/validate-rows.test.mjs` · `scripts/check-done.mjs`(7번 · 루트 슬라이스 `구현:` 줄도 파일을 맡음) · `.claude/rules/done-checklist.md` · `salt-microFe/.claude/skills/validate/SKILL.md` · `salt-microFe/.claude/skills/deliver/SKILL.md`
- **2026-12-03**: 주인 REQ 검사 — 이 브랜치에서 고친 스펙의 Changelog `구현:` 줄이 파일을 적었으면 머리 REQ 대신 그 스펙의 REQ 가 주인. 브랜치에서 지운 줄과 같은 줄(옮긴 줄)은 더한 줄로 세지 않는다 (`BFF-REQ-150`)
- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: DEV-001 FR-1~6 이 파일
- **2026-11-05**: 주인 REQ 검사에 `.sh`, `.json`, `.yml` 추가. 열거 값 lint 추가 (`MONEY-S2a-tips-content`)
- **2026-11-04**: 처음 작성, done
