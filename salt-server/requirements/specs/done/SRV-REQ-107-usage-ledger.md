---
id: SRV-REQ-107
split_from: SRV-REQ-050
feature: F008
area: server
kind: FUNC
title: "코치 > 해설 > LLM 사용량 원장 스키마 정의"
priority: medium
labels: [스키마 정의, 코치]
created: 2026-11-02
revised: 2026-12-03
source: "pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md FR-45 · FR-69"
---

## Summary

해설 공급자별 사용량 원장의 값을 정의한다.

공급자, 시도, 지연, 실패, 버린 문장 수를 남겨 공급자를 비교할 수 있게 한다.

---

## Data Definition

### 사용량 원장

| 항목 | 내용 |
|---|---|
| `provider` | `gemini`, `local_claude`, `local_codex` |
| `dropped_sentences` | 검사에서 버린 문장 수 |
| 로컬 CLI | 토큰 비용 0. 시도, 지연, 실패, 버린 문장 수는 남긴다 |
| 전체 토큰 상한 | `gemini`만 센다. 로컬 CLI는 시도 상한만 적용한다 |

### 공급자 비교 평가

| 항목 | 내용 |
|---|---|
| 명령 | `npm run explain:ab -- --provider <이름>` |
| 기준 | 로컬 CLI를 기본으로 두려면 블라인드 20건에서 템플릿보다 못하지 않아야 한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-050` 첫 파일의 대응 줄 참고
