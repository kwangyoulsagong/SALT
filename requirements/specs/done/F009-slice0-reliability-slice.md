---
id: SLICE-F009-0-RELIABILITY
title: "투자 > 코치 성적표 · 해설 > 신뢰성 슬라이스"
priority: high
labels: [슬라이스, 투자]
created: 2026-09-24
revised: 2026-12-03
---

## Summary

성적표와 해설의 숫자 이름, 기간, 출처를 바로잡는 슬라이스를 정의한다.

가장 나빴던 수익률의 이름, 모드의 채점 기간, 표본의 출처, 해설 캐시, 문장 검증, 해설 사실의 조립 위치를 바로잡는다.

---

## 범위

### 동작

| 항목 | 동작 |
|---|---|
| 가장 나빴던 수익률 | 필드 `worstObservedReturn`, 라벨 `가장 나빴던 수익률`. 계산은 같고 별칭은 두지 않는다 |
| 모드 기간 | 채점 기간과 같다. 단타 24시간, 장기 30일. 해설에도 같은 기간을 넣는다 |
| 표본 출처 | `sample_origin` 은 `live` · `backtest` · `synthetic`. 실측 성적은 `live` 만 세고 운영에서 합성은 집계하지 않는다. 열에 기본값 없음 |
| 로컬 개발 | `JUDGMENT_COUNT_SYNTHETIC=true` 일 때만 합성 표본을 센다 |
| 해설 캐시 키 | 모델이 받는 입력 전체의 해시. 캐시에 상한이 있다 |
| 숫자 검증 | 값, 단위, 방향, 근거 없는 인과를 검사한다 |
| 해설 요청 | `{ symbol, mode }` 만 받는다. 사실은 게이트와 같은 재료로 서버가 조립하고 `facts.hash` 를 둔다 |

### 범위 밖

- 데이터와 표본이 쌓여야 하는 P1 한계
- 사용자 거래 곡선의 실제 MDD
- 지표 이름 검증

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: C04 (SRV-REQ-025 FR-30 · 55, SRV-REQ-024 FR-30, BFF-REQ-024 FR-39, FE-REQ-026 FR-163) · C05 (SRV-REQ-025 FR-56, SRV-REQ-024 FR-103, FE-REQ-026 FR-164) · C06 (DB-REQ-017 FR-60, SRV-REQ-024 FR-172) · C02 (SRV-REQ-025 FR-57) · C03 (SRV-REQ-037 FR-7a, FEATURE-008 FR-42) · C01 (SRV-REQ-025 FR-58, FEATURE-008 FR-40, FE-REQ-028 FR-86a, BFF-REQ-025 FR-34) 이 파일
- **2026-09-24**: 신규 · C01~C06 완료. 원 진단 C01~C12 (feature-audits 2026-09-24), FEATURE-009 슬라이스 0
