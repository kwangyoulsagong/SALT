---
id: DB-REQ-039
feature: F014
area: db
kind: SCHEMA
title: "콘텐츠 > 금융 팁 content 스키마 정의"
priority: medium
labels: [스키마 정의, 콘텐츠]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips.md
---

## Summary

`content` 스키마의 글 메타 · 수정 이력 · 제도 파라미터 유효 구간 · 트리거 · 닫기 기록 · 퀴즈 표를 정의한다. 글 원문은 DB 에 두지 않는다.

글 원문은 레포 MDX 가 1안이다(검수 = PR 리뷰, FEATURE-014 Open Question). DB 에는 메타 · 제도 파라미터 · 트리거 · 사용자 기록만 둔다. 파일은 `V1__baseline.sql` · `V2__quiz_and_revision_lines.sql`(금융 팁 S2a · S2b)이고 계정은 `svc_content` 다. 슬라이스는 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`.

## Data Definition

### tip — 글 메타 (FR-1, FEATURE-014 FR-1)

| 컬럼 | 설명 |
|---|---|
| `slug` | 글 식별자. slug 형식 CHECK |
| 제목 · 출처 URL | 필수 |
| 작성일 · 검수일 · 기준 연도 | 날짜 순서 CHECK |
| `valid_until` | 유효 기한 |
| `status` | `published` · `needs_check` |
| 원문 해시 | 64자 |

- 필수 열은 NOT NULL 이다. 하나라도 없으면 INSERT 가 실패한다. 본문 열은 없다(원문은 레포 파일).

### tip_revision — 수정 이력 (FR-2, FEATURE-014 FR-2 · 7)

| 컬럼 | 설명 |
|---|---|
| 이전 해시 · 변경 요약 · 시각 | 공개한다 |
| `body_lines` | 그 판의 줄(개행 이음). 줄 diff 재료. S2b 전 행은 NULL |

- 쌓기만 하고 최근 먼저 조회한다. `body_lines` 는 V2 에서 더했다(더하기만, drop · 이름 변경 0).

### policy_param — 제도 파라미터 (FR-3, FEATURE-014 FR-3)

| 컬럼 | 설명 |
|---|---|
| `param_key` | 키(예: `marriage_tax_credit`) |
| `num_value` · `text_value` | 값(NUMERIC 또는 텍스트) |
| 단위 · `valid_from` · `valid_to` · 출처 · 기준일 | 유효 구간 정보 |

- 같은 키의 유효 구간이 겹치면 제약 위반이다. 트리거가 막는다(SQLSTATE 23P01).
- 트리거는 키 advisory lock 을 잡고, 걸린 스키마로 표를 찾는다. 관리자 psql 에서도 같은 검사가 돈다.

### trigger_rule — 트리거 규칙 (FR-4, FEATURE-014 FR-4)

- 트리거 종류(goal_created:wedding · month:11 · fixed_cost_increase 등) · 대상 `tip` · 활성.
- 원문에서 빠진 규칙은 `active=false` 로 둔다.
- 종류 열이 text 라 값 `fixed_cost_increased:housing` 을 마이그레이션 없이 더할 수 있다.

### tip_dismissal — 닫기 기록 (FR-5, FEATURE-014 FR-4)

- 열은 `user_id` · `tip_id` · 시각이다. 한 번 닫으면 다시 안 띄운다.
- (사용자, 글)이 키라 두 번 닫아도 한 행이다.

### quiz_answer — 퀴즈 (FR-6, FEATURE-014 FR-8)

- (사용자, 글)이 키다. 시도 수 · 처음 풀이 · 마지막 풀이 · 처음 맞힌 시각을 둔다.
- 처음 맞힌 시각이 카드이며 한 번 생기면 지우지 않는다. 시각 순서 CHECK. 맞힌 것만 부분 인덱스.

### outbox (FR-7, FEATURE-014 FR-3)

- `PolicyParamChanged` 행은 `SRV-REQ-044` 공통 테이블(outbox · processed_event · shedlock)이다.

### user_signal — 사용자 신호 (FR-8)

- 다른 서비스 이벤트에서 온 트리거 사실만 둔다. 이벤트 ID 가 키이고 금액 · 목표 이름은 없다.
- 내 숫자(서비스 간 사실)는 저장하지 않는다.

### 계약 영향

- 서버 `SRV-REQ-047`

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 구현 현황 표를 표별 정의로 풀었다
  - 수용 기준(이전 본문): 메타 하나 빠진 `tip` INSERT 실패 — 완료(종단 테스트 SQLSTATE 23502, `ContentEndToEndTest`). 같은 키 유효 구간 겹침 INSERT 실패 — 완료(종단 테스트 SQLSTATE 23P01, 트리거)
  - 정정(2026-11-05 S2a): FR-3 은 exclusion constraint 대신 같은 뜻의 트리거로 구현했다. `btree_gist` 확장을 서비스 계정이 못 만든다. FR-6 퀴즈는 S2a 에서 범위 밖이었다가 S2b 에서 done. FR-8 `user_signal` 신설
  - 구현: 금융 팁 S2a 커밋 `38e2d16d`, S2b 커밋 `d2d662d4`. 로컬 운영 DB `svc_content` 로그인 · Flyway V1 적용
- **2026-11-05**: 금융 팁 S2d(`MONEY-S2d-tips-my-numbers`) — **스키마 변경 없음**. FR-4 트리거 종류에 값 `fixed_cost_increased:housing` 하나 더(열이 text — 마이그레이션 0). 내 숫자(서비스 간 사실)는 저장하지 않는다
- **2026-11-05**: 금융 팁 S2b — FR-6 `quiz_answer` done · `tip_revision.body_lines` 추가(V2 — 더하기만, drop · 이름 변경 0). 로컬 운영 DB 적용(Flyway 기동). 커밋 `d2d662d4`
- **2026-11-05**: 금융 팁 S2a — to-do → in-progress. FR-1~5 · 7 done, FR-3 은 트리거로 정정(확장 권한), **FR-8 `user_signal` 신설**, FR-6 퀴즈는 S2b. 커밋 `38e2d16d` · 로컬 운영 DB `svc_content` 로그인 · Flyway V1 적용
- **2026-10-30**: 신규(to-do)
