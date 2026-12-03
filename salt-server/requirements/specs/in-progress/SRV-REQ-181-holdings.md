---
id: SRV-REQ-181
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "투자 > 국내 주식 > 거래 입력 · 보유 평가 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

국내 주식 거래를 기록하고 보유를 평가하는 동작을 정의한다.

서버가 저장한 국내 시세로 직접 평가한다.

---

## Feature Description

### 거래 입력

| 항목 | 동작 |
|---|---|
| `assetType` | `crypto`(기본), `kr_stock` |
| 대상 | 마스터에 있는 6자리 코드만. 없으면 404 |
| 호가 단위 | 단가가 배수가 아니어도 받는다 |
| 매도 확인 | 그 자산군 보유로 확인한다 |

---

### 평가

| 항목 | 동작 |
|---|---|
| 때 | 기록, 수정, 삭제 직후, 시세 회차 뒤, 서버 시작 |
| 시세 없는 보유 | 건드리지 않는다 |
| BFF 가격 반영 | 코인만 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-33, FR-34 (SRV-REQ-040 에서 나눔)
- **2026-10-08**: 구현
