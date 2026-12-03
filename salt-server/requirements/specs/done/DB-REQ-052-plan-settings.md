---
id: DB-REQ-052
split_from: DB-REQ-013
feature: F003
area: db
kind: SCHEMA
title: "플랜 > 밸류에이션 밴드 > 월 적립액 표 스키마 정의"
priority: high
labels: [스키마 정의, 플랜]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/to-do/FEATURE-003-monthly-accumulation-amount-feature.md
---

## Summary

사용자의 월 적립액을 담는 `plan_settings` 표를 정의한다.

사람마다 한 행이며, 사용자가 입력한 월 적립액 원값을 그대로 저장한다. 표 구조는 Kotlin `portfolio` 서비스가 관리한다.

---

## Data Definition

### plan_settings

| 열 | 타입 | 내용 |
|---|---|---|
| `user_id` | TEXT, 유일 | 사용자 |
| `monthly_base_krw` | DECIMAL(20,0) | 월 적립액 원값. 0보다 크고 1,000원 단위 |
| `previous_monthly_base_krw` | DECIMAL(20,0), 선택 | 이전 값. 있으면 같은 규칙 |
| `effective_week` | DATE | 반영 주(한국 시간 월요일) |
| `started_week` | DATE | 시작 주(한국 시간 월요일) |
| `created_at`, `updated_at` | TIMESTAMP | 생성, 수정 시각 |

- 상한과 하한 금액은 서버 설정값이다.
- 자산별 배분은 설정값이며 표에 두지 않는다.
- 데이터 등급 주석은 `financial: 밸류에이션 밴드 적립 월 적립액`이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `DB-REQ-013` 첫 파일의 대응 줄 참고
