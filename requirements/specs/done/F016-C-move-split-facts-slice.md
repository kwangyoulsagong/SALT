---
id: SLICE-F016-C-MOVE-SPLIT-FACTS
title: 루트 > 종목 상세 > 등락 나눠 보기·같은 날 사실 슬라이스
priority: high
labels: [슬라이스, 루트]
created: 2026-11-09
status: done
revised: 2026-12-03
---

## Summary

크게 움직인 날의 `왜 올랐을까`, `왜 떨어졌을까` 카드 슬라이스를 정의한다.

국내와 코인 상세에 오늘 등락을 시장, 업종, 종목 몫(%p)으로 나눠 보이고 같은 날 일어난 사실을 시각순으로 놓는다.

---

## 범위

### 영역

| 영역 | 내용 |
|---|---|
| 예측 | 국내 β(지수, 업종, 120거래일), 코인 β, 뷰 `forecast.v_move_beta_export` 와 평소 변동 σ (FC-REQ-027) |
| 서버 | 분해, 카드 조건, 같은 날 사실, 지수·업종 일별 이력 1년 채우기 `FHKUP03500100` (SRV-REQ-051) |
| DB | `forecast.move_beta` (DB-REQ-041) |
| BFF | `why-moved` 경로 2개, 표 행의 카드 표시 칸 (BFF-REQ-051) |
| 프론트 | 카드와 표 행 표시. 미리보기에도 카드와 국내 뉴스 (FE-REQ-063) |

### 계산

| 항목 | 값 |
|---|---|
| 종목 몫 | 등락 − 시장 몫 − 업종 몫 |
| β 를 못 읽음 | β=1 과 `market_adjusted` 라벨 |
| 업종 | 지수업종 중분류 우선 |
| 카드 조건 | 평소 변동의 2.5배이면서 3% 이상(국내 3.5%, 코인 3.1%) |
| β 와 σ | 예측 배치가 매일 미리 계산한다 |
| 코인 유의·주의 | `forecast.v_market_warning` 을 쓴다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FC-REQ-027 FR-1~3 · SRV-REQ-051 FR-7~10 · DB-REQ-041 FR-7 · BFF-REQ-051 FR-1 · FE-REQ-063 FR-1·6 이 파일. 문장(③)은 단계 D
- **2026-11-09**: done. `5d04cb3b`, `a109816b`, `78030f51`, `112c5876`, `a18d861d`, `5d39099f`. 확인 `requirements/reports/checklists/F016-C-move-split-facts.md`
