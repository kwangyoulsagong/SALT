---
id: F000-new-listing-null-price-slice
title: 루트 > 시세 > 신규 상장 빈 가격 슬라이스
labels: [슬라이스, 루트]
created: 2026-12-02
revised: 2026-12-03
---

## Summary

가격이 비어 있는 신규 상장 티커를 처리하는 슬라이스를 정의한다.

BFF 시세 워커는 가격과 등락률이 유한한 수이고 가격이 0보다 큰 티커만 캐시, 송신, 봉, 서버 묶음에 넣는다. 서버는 한 행 때문에 묶음 전체가 500 이 되지 않게 입력을 거른다.

---

## 범위

| 영역 | 내용 |
|---|---|
| BFF | 티커 가드 (BFF-REQ-058) |
| 서버 | 입력 경계 (SRV-REQ-067) |
| 프론트 | 바뀌지 않는다 |

- 페이로드 모양은 바뀌지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: BFF-REQ-058 · SRV-REQ-067 이 파일
- **2026-12-02**: 처음 작성. 거래 전 티커의 null 가격으로 5초마다 서버 500. 검증 `requirements/reports/checklists/F000-new-listing-null-price.md`, 회고 `requirements/reports/retrospects/F000-new-listing-null-price.md`
