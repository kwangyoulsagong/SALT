---
id: FC-REQ-059
split_from: FC-REQ-028
title: 예측 > AI 코치 > 예측 실험 기능 정의
feature: F017
area: forecast
kind: DATA
priority: high
created: 2026-11-09
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

사전등록 예측 실험의 범위와 진행 방식을 정의한다.

증명되지 않은 예측은 화면에 예측으로 내지 않는다. 가설은 사전등록한 뒤 등록 뒤 자료로 판정하고 시도 횟수를 공개한다.

---

## Feature Description

### 실험

| 키 | 내용 | 상태 |
|---|---|---|
| `vol-range@3`(H1) | 실현 변동성 HAR 범위. 코인 1h·국내 일봉 범위와 컨포멀 구간(250 날짜), 기준 어제 같음·EWMA(λ 0.94)·과거 분위 | 코인 통과 뒤 전진 확인 |
| `move-news@3`(H3) | 큰 움직임 × 소식 유무 × 거래량 | 전진 기록, 판정 2027-01-12, 02-11, 03-13 |
| H2, H4~H6 | 조건 골라 말하기, 선반영, 실적 뒤 흐름, 수급 쏠림 | 등록 전 |
| H7~H9, 확장 | 원화 신규 상장 뒤, 크기별 자기상관, 대형 코인 큰 하락 다음 날, 코인 H3·H1 확장 | 등록 전 |
| 추출 사실 피처, 코인 시장 몫(β) | 사실을 구조 변수로, 비트코인 대비 60일 β | 구현 전 |

- 80% 구간 덮임 합격 범위는 0.78~0.82, 95% 는 0.93~0.97 이다.
- 늦게 기록한 사건은 깨어난 지 2시간 뒤 값으로 쓴다.
- 판정 표본은 판정일 00:00 KST 전까지다.
- 실행: `vol_range`, `move_news`(매일, 매시 보정은 `ops/backfill.sh`).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-0, FR-2, FR-7 이 파일 · FR-1, FR-4 의 단타 채점 FC-REQ-056 · FR-3, FR-8 FC-REQ-057 · FR-4 점검 채점, FR-5, FR-6 FC-REQ-058 · FR-9~12 FC-REQ-059
