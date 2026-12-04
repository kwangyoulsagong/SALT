---
id: F010-whale-freshness-slice
title: 루트 > 투자 > 대형 체결 판단 재료 신선도 슬라이스
labels: [슬라이스, 투자]
created: 2026-12-04
---

## Summary

대형 체결을 코치 판단 재료로 쓸 때 하루보다 오래된 체결을 빼는 슬라이스를 정의한다.

서버가 대형 체결을 읽는 길 하나에서 24시간 넘은 체결을 거르고, 남는 것이 없으면 빠진 재료로 둔다. 종목 판단 · 판단 원장 · 코치 맥락이 같이 맞춰진다. 지금 규칙은 대형 체결 가중이 0 이라 점수 · 판정은 그대로다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 서버 | 대형 체결 판단 재료 신선도 (SRV-REQ-251) |
| BFF · 프론트 | 바꾸지 않음 — 응답 모양 그대로, 화면은 대형 체결 칸을 그리지 않는다 |
| 예측 | 바꾸지 않음 — 원장 원재료가 신선해지면 규칙 IC 라이브(FC-REQ-061)가 그대로 읽는다 |

---

## Changelog

- **2026-12-04**: 처음 작성 · done. 검증 `requirements/reports/checklists/F010-whale-freshness.md`, 회고 `requirements/reports/retrospects/F010-whale-freshness.md`
