---
id: DB-REQ-039
feature: F014
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
title: "콘텐츠 > 금융 팁 글 메타 · 수정 이력 스키마 정의"
priority: medium
labels: [스키마 정의, 콘텐츠]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

금융 팁 글의 정보와 수정 이력 표를 정의한다.

글 원문은 저장소의 MDX 파일이고, DB 에는 제목, 출처, 날짜, 상태와 수정 기록만 둔다.

---

## Data Definition

### 공통

| 항목 | 값 |
|---|---|
| 스키마 | `content` |
| 계정 | `svc_content` |
| 마이그레이션 | `V1__baseline.sql`, `V2__quiz_and_revision_lines.sql`, `V3__data_classification.sql` |

---

### tip

| 컬럼 | 설명 |
|---|---|
| `slug` | PK. 소문자, 숫자, `-` |
| `title`, `source_name` | 필수 |
| `source_url` | 필수. `https://` 로 시작 |
| `written_on`, `reviewed_on`, `valid_until` | 검수일은 작성일 이후, 유효 기한은 검수일 이후 |
| `base_year` | 2000~2100 |
| `status` | `published`, `needs_check` |
| `content_hash` | 원문 해시 64자 |
| `updated_at` | |

- 필수 값이 하나라도 없으면 저장에 실패한다. 본문 열은 없다.

---

### tip_revision

| 컬럼 | 설명 |
|---|---|
| `tip_slug` | 글 |
| `revised_at`, `summary` | 시각과 변경 요약 |
| `previous_hash` | 이전 원문 해시 |
| `body_lines` | 그 판의 줄을 줄바꿈으로 이은 글. 줄 비교에 쓴다. 이전 행은 null |

- 쌓기만 하고 최근 것부터 읽는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 2 이 파일 · FR-3~5 · 7 · 8 DB-REQ-117 · FR-6 DB-REQ-118
- **2026-11-05**: S2a · S2b 구현(커밋 `38e2d16d` · `d2d662d4`, `MONEY-S2a-tips-content-slice`), S2d 트리거 종류 추가(`MONEY-S2d-tips-my-numbers`). 겹침 금지는 확장 대신 트리거. 로컬 운영 DB 적용
- **2026-10-30**: 처음 씀(`FEATURE-014`, `SRV-REQ-047`)
- 참조: `SRV-REQ-044`
