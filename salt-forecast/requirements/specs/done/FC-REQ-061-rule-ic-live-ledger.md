---
id: FC-REQ-061
feature: F010
area: forecast
kind: FUNC
title: "예측 > 규칙 IC > 라이브 원장 측정 기능 정의"
priority: medium
labels: [기능 정의, 예측]
created: 2026-12-03
---

## Summary

서버 판단 원장을 표본으로 규칙 IC를 재는 배치를 정의한다.

지금 `rule-ic@1` 리포트는 과거 검산만 담는다. 첫 확인일 2026-11-23이 지났고 원장 표본을 읽는 작업이 없다.

---

## Feature Description

### 측정

| 항목 | 동작 |
|---|---|
| 표본 | 서버가 날마다 남기는 판단 원장 |
| 대상 | 단타 1시간 RSI, 업비트 고래, 서버 심리 원문 |
| 규칙 | 과거 검산과 같은 규칙 버전으로 비교 |
| 빈 날 | 채우지 않고 빈 날 수를 적는다 |
| 결과 | `rule-ic` 리포트에 라이브 절을 따로 둔다 |
| 기여 | 원장이 매긴 점수 기여가 아니라 원장의 원재료 값에 과거 검산과 같은 규칙 버전을 다시 적용한다 |
| 라벨 | 결정 시각의 1시간봉 종가에서 결정 후 h일의 1시간봉 종가까지의 로그수익률. h일이 지나지 않은 줄은 뺀다 |
| 판정 | 과거 검산과 같은 문턱(유효 날짜 250일). 모자라면 보류로 적는다 |
| 실행 | 매주 도는 규칙 IC 작업이 첫 확인일 뒤부터 같이 잰다 |

- 문턱 후보 70과 관망 50은 이 결과를 본 뒤 `rule-ic@2`로 따로 등록한다.

---

## Changelog

- **2026-12-04**: 구현 · done. 첫 측정은 창 18일 중 원장이 있는 날 7일, 종목이 20개 이상인 날 3일이라 1차 판정 다섯이 모두 보류다
- 구현: `salt-forecast/src/salt_forecast/domain/rule_live.py` · `salt-forecast/src/salt_forecast/domain/rule_items.py`(점수표를 공용 함수로) · `salt-forecast/src/salt_forecast/store/rule_ic.py`(`load_live_ledger`) · `salt-forecast/src/salt_forecast/scoring/rule_ic.py`(`render_live`) · `salt-forecast/src/salt_forecast/jobs/rule_ic.py`(`--live-only`)
  - 검증: `salt-forecast/requirements/reports/checklists/FC-REQ-061.md`

- **2026-12-03**: 새로 씀. 스펙 재작성 중 코드와 대조해 확인한 빈 곳
  - 관련 문서: `FC-REQ-008` · 사전등록 `rule-ic@1`
