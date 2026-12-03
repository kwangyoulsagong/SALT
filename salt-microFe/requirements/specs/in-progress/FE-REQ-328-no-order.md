---
id: FE-REQ-328
split_from: FE-REQ-027
feature: F004
area: fe
kind: FUNC
title: 투자 > AI 코치 > 주문하지 않기 기능 정의
priority: critical
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 화면이 주문으로 이어지지 않는 규칙을 정의한다.

주문 버튼과 거래소 링크가 없다.

---

## Feature Description

### 주문

| 항목 | 동작 |
|---|---|
| 버튼 | `주문하기` `매수하기` `매도하기` 를 만들지 않는다 |
| 외부 링크 | 거래소 링크를 만들지 않는다 |
| 끝 문구 | `계산만 했어요. 주문은 직접 하세요` |
| 한도 넘음 | 막지 않고 결과를 보인다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
