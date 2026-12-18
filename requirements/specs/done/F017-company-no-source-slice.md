---
id: F017-company-no-source-slice
title: 루트 > 코치 > 회사 사정 원천 없음 슬라이스
labels: [슬라이스, 코치, 한 장 패널]
created: 2026-12-18
---

## Summary

한 장 패널 회사 사정 칸에서 "원천은 있는데 사실을 못 뽑음(결함)"과 "쓸 수 있는 원천이 없음(소식 없음)"을 가르는 슬라이스를 정의한다.

서버가 원천 유무로 단을 가르고(`none` · `empty`), BFF 가 그대로 넘기고, 데스크톱 · 휴대폰 화면은 오류 색 없이 원천 없음 문구를 보이며, 운영 점검은 소식 없음을 결함과 따로 센다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 서버 | 회사 사정 원천 없음 단 · 실측이 결함으로 세지 않음 (SRV-REQ-261) |
| BFF | 한 장 패널 뷰모델 `none` · `empty` (BFF-REQ-154) |
| 프론트 | 회사 사정 원천 없음 문구 (FE-REQ-433) |
| 운영 | `ops/panel-cells.sql` 회사 사정 줄 `소식 없음 n` (SRV-REQ-261) |
| 결정 | 사용자 2026-12-18 — 소식 없음으로 분류하고 새 원천은 따로 찾는다 |

---

## Changelog

- **2026-12-18**: 처음 작성 · done. 검증 `requirements/reports/checklists/F017-company-no-source.md`, 회고 `requirements/reports/retrospects/F017-company-no-source.md`
