---
id: SRV-REQ-173
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "시장 > 국내 주식 > 종목 마스터 · 시세 대상 종목 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

국내 종목 목록을 받고, 그 가운데 시세를 모을 종목을 고르는 동작을 정의한다.

매일 아침 종목 마스터를 갱신하고, 보유, 관심, 시가총액 상위 순으로 대상을 정한다.

---

## Feature Description

### 종목 마스터

| 항목 | 동작 |
|---|---|
| 시각 | 매일 07:30 KST |
| 저장 | 전 종목을 한꺼번에 넣고 갱신. 사라진 종목은 `delisted_at` |
| 반쪽 파일 | 500종목 미만이면 멈춘다 |
| 상태 | 거래정지, 정리매매 표시를 함께 저장 (FC-REQ-020) |

---

### 대상 종목

| 항목 | 동작 |
|---|---|
| 순서 | 보유, 관심, 우선주를 뺀 주권 시가총액 상위 N |
| N | `KIS_UNIVERSE_TOP_N`, 기본 50 |
| 보유 목록 | `portfolio` 공개 API `heldSymbols("kr_stock")` |
| 대상이 바뀜 | 지표와 판단이 지금 대상 전부를 따라간다 (SRV-REQ-057) |
| 새로 든 종목 | 일봉 2년과 5분봉을 바로 받는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10, FR-11 (SRV-REQ-040 에서 나눔)
- **2026-11-11**: 새로 든 종목 즉시 채우기
- **2026-10-23**: 정리매매 표시 추가
