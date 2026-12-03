---
id: F000-portfolio-total-null-slice
title: 루트 > 투자 > 보유 요약 총액 없음 슬라이스
labels: [슬라이스, 루트]
created: 2026-12-03
---

## Summary

서버가 보유 요약 총액을 주지 않을 때 `0원` 대신 `-`를 보여 주는 슬라이스를 정의한다.

BFF는 총액을 `null`로 내려주고, 홈 투자 카드와 투자 화면의 내 보유 합계는 금액 자리에 `-`를 그린다.

---

## 범위

| 영역 | 내용 |
|---|---|
| BFF | 보유 요약 `totalKrw` 를 `number \| null` 로, 홈 투자 카드 `-` (BFF-REQ-149 · BFF-REQ-099 · BFF-REQ-046) |
| 프론트 | 투자 화면 내 보유 합계 `-` (FE-REQ-010) |
| 서버 | 바뀌지 않는다 |

- 서버가 총액을 주는 지금은 화면이 그대로다.

---

## Changelog

- **2026-12-03**: 처음 작성. 검증 `requirements/reports/checklists/F000-portfolio-total-null.md`, 회고 `requirements/reports/retrospects/F000-portfolio-total-null.md`
