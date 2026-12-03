---
id: SRV-REQ-105
split_from: SRV-REQ-050
feature: F008
area: server
kind: FUNC
title: "코치 > 해설 > 로컬 CLI 실행 격리 기능 정의"
priority: medium
labels: [기능 정의, 코치]
created: 2026-11-02
revised: 2026-12-03
source: "pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md FR-45 · FR-69"
---

## Summary

로컬 CLI를 실행할 때의 격리, 시간 제한, 로그 규칙을 정의한다.

프롬프트는 표준 입력으로만 넘기고, 도구를 모두 끈 채 빈 임시 폴더에서 실행한다.

---

## Feature Description

### 실행 조건

| 항목 | 동작 |
|---|---|
| 프롬프트 | stdin으로 넘긴다. 명령 인자에 넣지 않는다 |
| 도구 | 0개. Claude는 모든 도구 비허용, Codex는 `exec --sandbox read-only --skip-git-repo-check --json` |
| 설정, MCP | 읽지 않는다 |
| 작업 폴더 | 요청마다 만든 빈 임시 폴더. 끝나면 지운다 |
| 환경 변수 | PATH, HOME, 언어만 넘긴다 |
| 출력 형식 | 해설은 `stream-json`, 한 줄 요약은 `text` |

### 시간과 동시 실행

| 항목 | 값 |
|---|---|
| 한 번 실행 | 45초 |
| 서버 전체 동시 실행 | 2개. 넘으면 그 요청은 Gemini |
| 요청 중단 | `SIGTERM`, 3초 뒤 `SIGKILL`. 손자 프로세스까지 끝낸다 |

### 로그

| 대상 | 규칙 |
|---|---|
| 프롬프트, 응답 원문 | 남기지 않는다 |
| stderr | 첫 200자만. 토큰처럼 보이는 문자열은 가린다 |
| 계정, 구독 정보 | 응답과 로그에 담지 않는다 |
| 프롬프트 내용 | 보유 수량, 평단, 원화 손익을 넣지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-050` 첫 파일의 대응 줄 참고
