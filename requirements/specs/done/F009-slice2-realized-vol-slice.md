---
id: SLICE-F009-2-REALIZED-VOL
title: 루트 > 예측 > 종목 실현 변동성 슬라이스
priority: high
labels: [슬라이스, 루트]
created: 2026-09-24
revised: 2026-12-03
---

## Summary

종목 실현 변동성을 계산해 서버가 읽는 슬라이스를 정의한다.

`salt-forecast` 가 매일 289종목의 EWMA 변동성을 계산하고 채점해 `forecast.realized_vol` 에 쓰며, 서버는 뷰로 읽는다. 사이즈 계산의 변동성 타깃 비중의 분모다.

---

## 범위

### 영역

| 영역 | 내용 |
|---|---|
| 예측 | 변동성 계산과 채점 (FC-REQ-006) |
| DB | `forecast.realized_vol` 과 뷰 (DB-REQ-031) |
| 서버 | `realizedVolatility` 메서드. 응답 계약은 바뀌지 않는다 (SRV-REQ-038) |

### 결정

| 항목 | 값 |
|---|---|
| 값 | EWMA 로 고정한다. GARCH 는 도전 모델이고 26주 라이브 채점 뒤에 올린다 |
| 60일 이동 분산에 지는 종목 | `insufficient_data`. 0 이나 대체값을 주지 않는다 |
| GARCH 구현 | 격자 최대우도. 추가 의존성이 없고 결과가 결정적이다 |
| 서버 신선도 | 3일 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FC-REQ-006 FR-1~8(FR-9 승격) · DB-REQ-031 FR-8 · SRV-REQ-038 FR-11 이 파일
- **2026-09-24**: 처음 작성
