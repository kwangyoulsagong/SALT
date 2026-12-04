---
id: F008-neighbor-sort-collation-slice
title: 루트 > 예측 > 이웃 함수 정렬 비용 슬라이스
labels: [슬라이스, 예측]
created: 2026-12-04
---

## Summary

온톨로지 이웃 함수 두 개가 다시 200ms 를 넘던 것을 결과를 바꾸지 않고 되돌리는 슬라이스를 정의한다.

점마다 하나를 고르는 정렬의 묶음 키만 바이트 순서로 바꾼다. 함수 정의는 서버 Prisma 마이그레이션이다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 예측 | 이웃 함수 성능 기준 (FC-REQ-063) |
| 서버 | 마이그레이션 하나 (DB-REQ-136). 서버 코드는 바꾸지 않음 |
| BFF · 프론트 | 바꾸지 않음 |

---

## Changelog

- **2026-12-04**: 처음 작성 · done. 검증 `requirements/reports/checklists/F008-neighbor-sort-collation.md`, 회고 `requirements/reports/retrospects/F008-neighbor-sort-collation.md`
