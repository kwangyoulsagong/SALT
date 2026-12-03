---
id: BFF-REQ-124
split_from: BFF-REQ-045
area: bff
kind: ARCH
title: "공통 > 서버 이전 > 응답 비교 구조 정의"
priority: high
labels: [구조 정의, bff]
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

새 서버가 옛 서버와 같은 응답을 주는지 비교하는 구조를 정의한다.

---

## Requirements

### 녹화와 재실행

- BFF가 부르는 서버 API의 요청과 응답을 녹화하고(`GOLDEN_RECORD_DIR`) 다시 실행해 비교한다(`npm run golden:replay`).
- 시각, UUID, cuid, 추적 키처럼 달라지는 값은 맞춰서 비교하고 숫자는 그대로 비교한다.
- 로그인 API(`/auth/*`)는 녹화하지 않고 비밀 값은 가린다.

### 비교 실행(`shadow`)

| 항목 | 동작 |
|---|---|
| 보내는 요청 | `GET` · `HEAD`만. 스트림 제외 |
| 동시 | 4개 |
| 차이 기록 | 경로, 상태, 처음 달라진 위치만(`var/shadow/*.jsonl`) |
| 보고 | `npm run shadow:report` |

- 쓰기 요청은 새 서버에 보내지 않는다.
- 일주일 동안 차이가 없어야 경로를 바꾼다. 비교한 것이 0건이면 통과가 아니다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2~4 이 파일
- **2026-11-03**: 구현(`cc184c3a`에서 토큰 녹화 제외 등)
