---
id: SLICE-F011-5E-KR-STATUS-SUPPRESSION
title: 루트 > 예측 > 국내 종목 상태 억제 슬라이스
priority: high
labels: [슬라이스, 루트]
created: 2026-10-23
revised: 2026-12-03
---

## Summary

거래 상태가 있는 국내 종목의 전망 억제 슬라이스를 정의한다.

정리매매, 거래정지, 관리종목, 투자경고·위험 종목은 전망 범위 대신 상태를 보인다.

---

## 범위

### 영역

| 영역 | 내용 |
|---|---|
| 예측 | 판정과 게이트 열 2개 (FC-REQ-020) |
| 서버 | 마스터 정리매매 칸, 사유 4개 전달 (SRV-REQ-040, SRV-REQ-037) |
| DB | `kr_stock_master.is_liquidation` 추가 (DB-REQ-033) |
| 프론트 | 문구 4개 (FE-REQ-041, FE-REQ-038) |
| BFF | 사유 문자열을 그대로 넘긴다 |

### 판정

| 항목 | 값 |
|---|---|
| 원천 | `kr_stock_master`(KIS 마스터, 매일 07:30) |
| 위치 | 예측 `kr_daily` 게이트 한 곳 |
| 적용 범위 | 동기화 시각 뒤 3일 안의 as_of. 백테스트와 채점에는 적용하지 않는다 |
| 우선순위 | 정리매매 > 거래정지 > 관리종목 > 투자경고·위험 |
| 다른 사유와 겹침 | 상태가 표본, 신선도 사유보다 먼저 |
| 투자주의(01) | 억제하지 않는다 |
| 상장 60거래일 미만 | 유니버스 `kr-universe` 의 250봉 조건이 이미 막는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FC-REQ-020 FR-9 · SRV-REQ-040 FR-10 · ADR-003 §8 이 파일
- **2026-10-23**: 처음 작성. `acb66bf`. 확인 `requirements/reports/checklists/F011-slice5e-kr-status-suppression.md`
