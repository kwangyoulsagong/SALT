---
id: FC-REQ-044
split_from: FC-REQ-011
title: 예측 > 메타 모델 > meta-model@2 판정 기능 정의
feature: F010
area: forecast
kind: DATA
priority: high
created: 2026-09-29
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §6-2 · §6-3 4 · 5 · 9 · 10단계 · §10 슬라이스 4
pm: pm/requirements/specs/in-progress/FEATURE-010-judgment-ledger-rule-check.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

기저율에 종목 간 순위를 더한 `meta-model@2` 실행을 정의한다.

시점 몫은 학습 창 기저율로 두고 모델은 날짜 안 순위만 로짓에 더한다. 결과는 채택 안 함이다.

---

## Feature Description

### 모델

| 항목 | 정의 |
|---|---|
| 식 | p = σ(logit b_t + s), 절편 없음 |
| s 의 재료 | 순위 피처 9개와 펀딩 결측 |
| 셔플 점검 | 종목 간 AUC 둘 |
| 그 밖 | 라벨, 피처, 창, 보정, 문턱은 @1 그대로 |
| 작업 | `jobs/meta_model_v2` |

---

### 결과

| 조건 | 값 | 결과 |
|---|---|---|
| 종목 간 AUC 하한 > 0.52 | 0.599 [0.577, 0.623] | 통과 |
| 규칙 대비 AUC 차 하한 > 0 | +0.109 | 통과 |
| 셔플 두 점검 | 0.509, 0.498 | 통과 |
| ECE ≤ 0.05 | 0.040 | 통과 |
| BSS 하한 > 0 | −0.018 [−0.042, +0.007] | 못 넘음 |

- 이 라벨과 피처로는 화면에 보일 확률 자격이 없다. 목표 비중은 확률 없이 낸다.
- `meta-model@3` 은 새 표본(라이브 원장) 없이 등록하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8 이 파일 · FR-9 채택이 없어 만들지 않음 · FR-10 FC-REQ-044
