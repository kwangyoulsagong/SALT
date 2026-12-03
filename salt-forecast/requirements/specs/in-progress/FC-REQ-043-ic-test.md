---
id: FC-REQ-043
split_from: FC-REQ-008
title: 예측 > 규칙 IC > 항목별 IC 판정 기능 정의
feature: F010
area: forecast
kind: DATA
priority: high
created: 2026-09-29
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §6-3 · §6-4 · §10
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

코치 규칙 점수 항목의 IC 판정을 정의한다.

항목마다 규칙이 뜻하는 방향으로 이후 수익률의 순위를 맞히는지 `rule-ic@1` 로 재고 `forecast.rule_ic` 에 실행마다 쌓는다. 서버 가중은 표가 아니라 코드 커밋으로 바꾼다.

---

## Feature Description

### 사전등록

| 항목 | 동작 |
|---|---|
| 파일 | `preregistration/2026-09-27-rule-ic.toml` |
| 저장 | `forecast.preregistration` 에 키, 등록일, git sha, 원문 sha256. 같은 키에 다른 내용이면 실패, UPDATE 는 트리거가 막는다 |

---

### 재현과 라벨

| 항목 | 정의 |
|---|---|
| 규칙 | `mode-decision@1`(등록이 잰 버전)과 `@2` 를 서버와 같은 값으로 재현 |
| 라벨 | 고정 지평 로그수익률, 삼중 장벽(+2σ_h, −1σ_h, 수직 h, σ 는 EWMA λ 0.94 과거만). 같은 날 둘 다면 하단 |
| 저장 | 라벨은 저장하지 않고 `as_of` 로 다시 만든다 |

---

### 판정

| 항목 | 값 |
|---|---|
| 단면 | 날짜별 스피어만, 종목 20 미만 제외 |
| CI | 이동 블록 부트스트랩 95%, 블록 max(7, 2h), 2000회 |
| 공포탐욕 | 시계열 IC(동일가중 시장 수익률) |
| 판정 | `keep`, `reverse`, `zero_weight`, `insufficient`(날짜 250 미만) |
| 탐색 | BTC 200일선 위, 아래 국면별 요약 |
| 리포트 | `reports/rule-ic-<키>-<날짜>.md`, 1차 판정표 먼저, 탐색 전부 |

---

### 라이브 원장

- 단타 1시간봉 RSI 와 업비트 대형 체결은 서버 원장(SRV-REQ-024)으로 잰다. 첫 확인일은 2026-11-23 이다.
- 읽을 때 `asset_class = 'crypto'` 만 거른다.
- 실행: 마지막 성공 156시간 뒤(`ops/daily.sh`).
- 국내 패널은 같은 틀의 `rule-ic-kr@1` 로 잰다(FC-REQ-059).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2~4 이 파일 · FR-1, FR-5~9 FC-REQ-043 (DB-REQ-029 FR-19)
