---
id: FC-REQ-011
title: 예측 > 메타 모델 > meta-model@1 판정 기능 정의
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

익절 먼저 확률을 낼 자격을 재는 `meta-model@1` 실행을 정의한다.

규칙 점수에 피처 11개를 더한 모델을 CPCV 와 walk-forward 로 재고 리포트를 남긴다. 결과는 채택 안 함이라 확률을 발행하지 않는다.

---

## Feature Description

### 사전등록

| 항목 | 값 |
|---|---|
| 파일 | `preregistration/2026-09-29-meta-model.toml` |
| 라벨 | 20일 삼중 장벽 +2σ/−1σ, 상단 먼저 = 1 |
| 격자 | 7일마다 |
| 라이브 표시 게이트 | 결산 200 이상, ECE ≤ 0.05, BSS > 0, 첫 확인 2026-11-23 |

---

### 모델과 채점

| 항목 | 정의 |
|---|---|
| 피처 | `mode-decision@2` 장기, 단타 총점, `mom_28d`, BTC 대비 5일과 20일, σ 365일 분위, 거래대금 30일 z, 365일 낙폭, BTC 200일선, HMM p_high, 펀딩 7일 |
| 학습기 | 기저율, 규칙만, 로지스틱, 단조 LightGBM(leaves 8, min_leaf 200, 200라운드) |
| CPCV | 6군 중 2 시험(15분할), 퍼지 [a−20일, b+20일], 엠바고 7일 |
| walk-forward | 4주 재학습, 4년 창, 최소 104주, 직전 52주 OOS 로 Beta 보정 |
| 지표 | AUC, ECE(10 등빈도), Brier, BSS, BY-FDR, DSR |
| 선택 | 로그손실 차 CI 상한 < 0 일 때만 LightGBM |
| 작업 | `jobs/meta_model`(주기 없음), `--dry-run`, `--no-report` |

---

### 결과 (2018-01-22 ~ 2026-09-07, 42,654행)

| 조건 | 값 | 결과 |
|---|---|---|
| CPCV AUC 하한 > 0.52 | 0.652 [0.613, 0.691] | 통과 |
| 로그손실 차 CI 상한 < 0 | −0.0124 | 통과 |
| 날짜 안 셔플 CI 가 0.5 포함 | 0.609 | 못 넘음 |
| ECE ≤ 0.05 | 0.034 | 통과 |
| BSS 하한 > 0 | −0.005 [−0.025, +0.019] | 못 넘음 |

- 셔플 실패는 누수가 아니라 풀링 AUC 로 정의한 점검 설계 문제다(종목 간 AUC 0.491, 전체 셔플 0.495). 등록대로 무효 판정은 그대로 둔다.
- 규칙 점수만의 AUC 는 0.525 로 거의 못 맞힌다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8 이 파일 · FR-9 채택이 없어 만들지 않음 · FR-10 FC-REQ-044
- **2026-11-12**: 리포트 날짜를 KST 로
- **2026-10-29**: 삼중 장벽 재설정은 @3 등록 때로 정리
- **2026-09-29**: 작성, 두 등록 모두 채택 안 함(`8846a4f`, `4163e18`)
