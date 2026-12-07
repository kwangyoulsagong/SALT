---
id: FC-REQ-062
feature: F010
area: forecast
kind: FUNC
title: "예측 > 거래 유의 · 주의 > 라이브 통계 기능 정의"
priority: medium
labels: [기능 정의, 예측]
created: 2026-12-03
---

## Summary

업비트 거래 유의와 주의가 켜진 뒤의 초과수익을 재는 배치를 정의한다.

사전등록 `market-warning@1`의 첫 확인일은 2026-11-25였고, 이 통계를 계산하는 작업은 아직 없다.

---

## Feature Description

### 계산

| 항목 | 동작 |
|---|---|
| 대상 사건 | 거래 유의 또는 주의가 켜진 때 |
| 값 | 켜진 뒤 1일, 7일의 초과수익 |
| 표본 | 쌓아 둔 스냅샷. 과거를 새로 만들지 않는다 |
| 실행 | 매일 도는 배치에서, 결과는 리포트 파일 |
| 표본이 적음 | 값 대신 표본 수와 이유를 적는다 |

- 비교 기준과 판정 규칙은 사전등록 `market-warning@1`을 그대로 쓰고, 결과를 본 뒤에 바꾸지 않는다.
- 투자유의 종목에 판정을 내지 않는 정책은 이 결과와 상관없이 유지한다.

### 등록이 정하지 않은 것 (결과 전에 정함)

| 항목 | 정한 값 | 이유 |
|---|---|---|
| 전날 | 직전 스냅샷(36시간 안) | 스냅샷이 UTC 자정 앞뒤(KST 08~10시)에 찍혀 날짜로 묶으면 한 날에 두 회차 · 빈 날이 생긴다 |
| 직전 스냅샷이 36시간보다 멂 | 사건에서 빼고 센다 | 언제 켜졌는지 모른다 |
| 직전 스냅샷에 종목이 없음 | 사건이 아니다 | 꺼짐을 본 적이 없다(새 상장) |
| 진입 · 끝 | 켜짐을 본 뒤 마감한 첫 일봉 종가 → 그 + h일 일봉 종가 | 본 시각 앞에 마감한 봉은 쓰지 않는다 |
| 동일가중 | 진입 · 끝 봉이 다 있는 원화 종목의 매수 보유 평균의 로그 | 등록 "업비트 원화 동일가중" |
| 안 닫힘 · 봉 없음 | 끝 봉이 시장 어디에도 없으면 안 닫힘, 시장엔 있는데 그 종목만 없으면 봉 없음 | 수집 지연을 거래 종료로 세지 않는다 |
| 부트스트랩 날 | 진입 일봉 | 진입 봉이 같은 사건은 같은 수익 구간을 나눠 가진다 |
| 결과 | `reports/market-warning-market-warning-1-<KST 날짜>.md` · DB 쓰기는 사전등록 한 행과 `job_run` 뿐 | |

---

## Changelog

- **2026-12-07**: 같은 브랜치에서 업비트 일봉 멈춤(`FC-REQ-064`)을 고치고 다시 잼 — 같은 네 칸 음 · 여덟 칸 보류
- **2026-12-07**: 구현 · done. 매일 배치 끝에 `market_warning` 단계. 개발 트리 첫 측정(스냅샷 23회 · 켜짐 240건)은 주의 · 거래량 급등과 입금량 급등의 1 · 7일 네 칸만 사건 30 이상이고 넷 다 음, 나머지 여덟 칸은 보류. 스냅샷은 11-16 부터만 있다(`forecast` 의 `job_run` · 사전등록 기록도 모두 그날부터 — 09-30 ~ 11-15 회차는 DB 에 없다)
- 구현: `salt-forecast/src/salt_forecast/domain/market_warning.py` · `salt-forecast/src/salt_forecast/store/market_warning.py`(`load_snapshots`) · `salt-forecast/src/salt_forecast/scoring/market_warning.py` · `salt-forecast/src/salt_forecast/jobs/market_warning.py` · `salt-forecast/ops/daily.sh`
  - 검증: `salt-forecast/requirements/reports/checklists/FC-REQ-062.md`

- **2026-12-03**: 번호를 바꿈. 처음 매긴 `FC-REQ-060`은 이미 다른 스펙이 쓰고 있었다
- **2026-12-03**: 새로 씀. 스펙 재작성 중 코드와 대조해 확인한 빈 곳
  - 관련 문서: `FC-REQ-014` · 사전등록 `market-warning@1`
