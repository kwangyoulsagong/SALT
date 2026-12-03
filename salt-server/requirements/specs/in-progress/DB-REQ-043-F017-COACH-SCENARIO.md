---
id: DB-REQ-043
feature: F017
area: db
kind: MIGRATION
title: "코치 > 해설 저장본 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-11-10
revised: 2026-12-03
status: in-progress (2026-11-10 FR-6 출처 라벨 · 2026-11-11 FR-3 기저율 · FR-7 점검 원장 · FR-1 해설 스냅샷 · FR-6 등급 · FR-2 단타 확률(단계 5) · 2026-11-12 FR-4 소식 태그(단계 6) — 나머지 to-do)
source: pm/requirements/specs/in-progress/FEATURE-017-ai-coach-best-case.md
---

## Summary

해설 저장본 표 `explanation_snapshot` 을 정의한다.

종목, 모드, 지문마다 한 행이고 고치지 않으며, 읽기는 최신 행을 인덱스로 찾는다.

---

## Data Definition

### explanation_snapshot

| 컬럼 | 설명 |
|---|---|
| `id` | |
| `symbol`, `mode` | `scalp`, `long_term` |
| `fingerprint` | 다시 만들지 판단하는 지문 |
| `action` | 만들 때의 판단. 이전 해설은 같은 방향일 때만 보인다 |
| `source` | `llm`, `llm_checked`. AI 단만 저장 |
| `provider` | 만든 곳 |
| `sentences` | jsonb `[{section, text, citations[{id,label,at}]}]` |
| `verifier` | jsonb `{sentences, dropped, promptVersion, verifierVersion}`. 원문 없음 |
| `facts_hash` | 사실표 해시 |
| `generated_at` | 만든 시각 |

| 제약과 인덱스 | |
|---|---|
| 유일 | `(symbol, mode, fingerprint)` |
| 읽기 | `explanation_snapshot_latest_idx (symbol, mode, generated_at DESC)` |
| 변경 | UPDATE 를 트리거로 막는다 |
| 보관 | 최근 5벌과 최근 30일의 날마다 1벌 |

| 마이그레이션 | `20261111150000_explanation_snapshot`. 되돌리기 `DROP TABLE` |

### 문장 조합 이름

| 값 | `conclusion`, `cause`, `evidence`, `result`, `company`, `track`, `miss`, `caution` |
|---|---|

- 옛 값은 읽기 호환만 한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-10 이 파일. FR-2 DB-REQ-043-02. FR-3, 4 DB-REQ-043-03. FR-5, 6, 7 DB-REQ-043-04. FR-8, 9 DB-REQ-043-05. FR-11~15 DB-REQ-043-06. FR-12 는 아직 없음
- **2026-11-26**: 해설 저장본 보관 규칙 변경(`SRV-REQ-063`)
- **2026-11-16**: FR-8, 13~15 원인 스냅샷, 실험, 온톨로지 표
- **2026-11-14**: FR-9 `extracted_fact`. FR-11 회사 사정 표는 만들지 않음
- **2026-11-13**: FR-8~12 계획(`FEATURE-017` v4)
- **2026-11-12**: FR-4 소식 종류
- **2026-11-11**: FR-1, 2, 3, 6 등급, 7
- **2026-11-10**: 신규, FR-6 출처 라벨
