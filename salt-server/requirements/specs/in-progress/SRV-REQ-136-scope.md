---
id: SRV-REQ-136
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > 저장 추천 > 추천 대상 범위 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

저장 추천이 다루는 대상과 빼는 대상을 정의한다.

개별 미국 주식 신규 매수는 추천하지 않고, 국내 주식은 저장 추천에서 빼 그 사실을 응답에 담는다.

---

## Feature Description

### 범위

| 대상 | 동작 |
|---|---|
| 미국 개별 주식 신규 매수 | 추천하지 않는다 |
| 국내 주식 | 저장 추천 대상이 아니다. 판단은 종목 판단 경로에서 한다 |
| 거래소 투자유의 코인 | 후보에서 뺀다(보유 종목의 매도 후보 포함). 순위는 유지. 경보 읽기에 실패하면 빼지 않는다 |

### 제외 사실

| 값 | 설명 |
|---|---|
| `excluded[].assetType` | `kr_stock` |
| `reasonCode` | 국내 판단 표본이 20 이상이면 `symbol_judgment_only`, 아니면 `insufficient_history` |
| `progress` | `largestGroupSample`, `requiredSample`(20) |

### 점수 표시

| 항목 | 동작 |
|---|---|
| `scoreNote` | 점수는 확률이 아니라고 알릴 값을 담는다 |
| 확률 | 점수를 확률로 바꾸지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
