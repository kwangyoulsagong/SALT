---
id: DB-REQ-128
split_from: DB-REQ-041
feature: F016
area: db
kind: SCHEMA
title: "코치 > 왜 움직였나 > 설명 스냅샷 스키마 정의"
priority: high
labels: [스키마 정의, 시장]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

왜 움직였나 설명 문장의 생성 시도를 저장하는 `move_explanation` 을 정의한다.

실패를 포함해 시도 하나가 한 행이고, 한 번 쓴 행은 고칠 수 없다. 사용자 컬럼과 원문은 없다.

---

## Data Definition

| 컬럼 | 설명 |
|---|---|
| `id` | PK |
| `asset_class` | `kr` \| `crypto` |
| `symbol`, `trade_date`, `fingerprint` | 사실 지문. `asset_class` 와 함께 유니크 |
| `gate` | `ok` \| `no_citation` \| `guard_blocked` |
| `text`, `citations` | 문장과 인용 id. `gate = ok` 이면 둘 다 있고, 아니면 아니다(CHECK) |
| `fact_count`, `rejections` | 사실 수와 거절 사유 |
| `provider`, `model`, `prompt_version`, `verifier_version` | |
| `generated_at` | |

| 항목 | 내용 |
|---|---|
| 불변 | UPDATE 를 막는 트리거 |
| 인덱스 | `(asset_class, symbol, trade_date, generated_at DESC)`. 그날 시도 조회 0.15ms |
| 쓰임 | 같은 지문은 LLM 을 한 번만 부르고, 하루 상한을 이 행으로 센다 |
| 뷰 | `v_move_explanation_export`. 예측의 주간 리포트가 읽는다 |
| 서비스 경계 | 코치는 시장의 카드를 공개 API 로만 읽고 스키마를 넘어 조인하지 않는다 |
| 마이그레이션 | `20261112120000_move_explanation`. 되돌리기는 뷰와 표 삭제 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-8, FR-9 (DB-REQ-041 에서 나눔). 계약은 `SRV-REQ-051`, `SRV-REQ-052`
- **2026-11-12**: 적용 완료
- **2026-11-06**: 신규
