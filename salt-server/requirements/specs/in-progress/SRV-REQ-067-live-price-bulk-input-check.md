---
id: SRV-REQ-067
feature: F000
area: backend
kind: FIX
status: in-progress
title: "시장 > 시세 일괄 반영 입력 검사 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-12-02
revised: 2026-12-03
---

## Summary

서버 안쪽 시세 일괄 반영 경로가 잘못된 행을 처리하는 동작을 정의한다.

가격이나 변동률이 숫자가 아닌 행만 건너뛰고 나머지는 반영한다. 한 행 때문에 전체가 실패하지 않는다.

---

## Feature Description

### 대상 경로

| 경로 | 반영 대상 |
|---|---|
| `POST /api/investment/internal/update-prices` | 관심 종목 시세 |
| `POST /api/portfolio/internal/update-prices` | 보유 평가 |

---

### 행 검사

| 값 | 조건 |
|---|---|
| `symbol` | 1~20자 |
| `currentPrice` | 0보다 큰 유한수 |
| `priceChange24h` | 유한수. 관심 종목 경로만 |

---

### 결과

| 입력 | 결과 |
|---|---|
| 본문이 배열이 아님 | 400 |
| 틀린 행 | 버리고 나머지를 반영 |
| 버린 종목 | 응답 `data.skipped` 에 심볼 |
| 경고 로그 | 종목마다 한 시간에 한 줄 |

- 예: 체결이 아직 없는 새 상장 코인의 가격이 `null` 이면 응답은 200 이고 `skipped` 에 그 심볼이 담긴다.
- DB 표는 바뀌지 않고, BFF 는 그대로다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 이 파일
- **2026-12-02**: 신규, FR-1~3 구현과 실측(`fix/srv-req-067-069-coin-judgment-inputs`, `F010-coin-judgment-inputs-slice`). 15:06 KST 부터 가격 `null` 한 행으로 500 이 5초마다 났음. 남은 것: 운영 서버 재기동 뒤 500 이 멈춘 것 확인
