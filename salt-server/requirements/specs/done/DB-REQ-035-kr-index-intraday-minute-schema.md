---
id: DB-REQ-035
feature: F011
area: db
kind: DATA
title: "시장 > 국내 지수 장중 분 기록 스키마 정의"
priority: high
labels: [스키마 정의, 시장]
created: 2026-10-30
revised: 2026-12-03
status: done (2026-11-02)
source: salt-server/requirements/specs/done/SRV-REQ-042-kr-market-summary-band-api.md
---

## Summary

국내 지수의 장중 분 단위 값을 쌓는 `kr_index_ticks` 표를 정의한다.

정규장과 종가 단일가 동안 지수마다 1분에 한 행이 쌓이고, 요약 띠의 스파크라인이 이 값을 읽는다.

---

## Data Definition

### kr_index_ticks

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `code` | text | 지수 코드 |
| `at` | timestamp(3) | 분 단위로 내린 UTC 시각 |
| `value` | decimal(18,4) | 그 분의 지수 값 |

- PK 는 `(code, at)` 이다. 같은 분에 두 번 쓰면 한 행이다.
- 장전과 장후에는 쓰지 않는다.

---

### 읽기와 보존

| 항목 | 내용 |
|---|---|
| 읽기 | 지수마다 마지막 기록의 KST 날짜 범위를 읽는다. 장 전이나 휴장일에는 직전 거래일 선이 나온다 |
| 실행 계획 | PK 역순 1행과 범위 스캔, 0.18ms |
| 양 | 지수 2종 × 390분, 하루 약 780행 |
| 보존 | 달력 10일. 긴 연휴에도 3거래일 이상이 남는다 |
| 정리 | 평일 15:50 KST 에 하루 한 번 `DELETE` 한 문장 |
| 마이그레이션 | `20261102160000_kr_index_ticks`. 표 추가만 |
| 되돌리기 | `DROP TABLE kr_index_ticks;`. 다른 표가 참조하지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 이 파일 · FR-5 DB-REQ-078
- **2026-11-02**: 구현 완료. 보존을 "3거래일"에서 "달력 10일"로 바꿈
- **2026-10-30**: 신규
