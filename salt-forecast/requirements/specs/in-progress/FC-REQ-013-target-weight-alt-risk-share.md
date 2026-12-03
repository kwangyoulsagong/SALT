---
id: FC-REQ-013
title: 예측 > 목표 비중 > 알트 위험 몫 판정 기능 정의
feature: F010
area: forecast
kind: FUNC
priority: high
created: 2026-09-29
source: pm/requirements/specs/in-progress/FEATURE-010-judgment-ledger-rule-check.md OQ 5 · FC-REQ-012 회고
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

알트에 목표 비중 몫을 줄지 정하는 `target-weight@2` 판정을 정의한다.

결과는 채택 없음이라 서버의 알트 몫은 0 이고 화면은 알트에 기록 없음을 보인다.

---

## Feature Description

### 판정

| 항목 | 값 |
|---|---|
| 사전등록 | `preregistration/2026-09-29-target-weight-v2.toml` |
| 비중 | core 목표 σ × (1 − a), 알트 × a 를 따로 역변동성. a = 0 이면 @1 의 core |
| 후보 | a = 0.10, 0.20 × 목표 σ 5개 |
| CI | Bonferroni 보정 쌍 부트스트랩, a = 0 과 같은 인덱스 |
| 탐색 | a 0.05, 알트 상위 3, 2개 |
| 작업 | `jobs/target_weight_v2` |
| 서버 반영 | `TARGET_WEIGHT_ALT_SHARE = null`(SRV-REQ-024) |

---

### 결과

- 두 후보 모두 5개 목표 전부에서 ΔCalmar 점추정이 음이다. 목표 0.15 의 98.75% CI 는 [−0.11, −0.00], [−0.22, −0.01]이다.
- 알트 평균 비중 1~12%로도 CAGR 이 1~6%p 낮아졌다.
- 같은 8년 표본으로 알트 규칙을 다시 등록하지 않는다. 상장폐지 종목은 수집하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 이 파일 · FR-5~6 FC-REQ-045 (DB-REQ-029 FR-21)
- **2026-12-02**: 늦게 들어온 봉 때문에 원장이 멈추던 결함 수정(FC-REQ-030)
- **2026-11-12**: 리포트 날짜를 KST 로
- **2026-09-29**: 작성, 채택 없음(`2e28f15`)
