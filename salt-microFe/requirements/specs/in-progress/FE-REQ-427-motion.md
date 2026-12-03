---
id: FE-REQ-427
split_from: FE-REQ-079
feature: F017
area: frontend
kind: FEATURE
title: 투자 > AI 해설 > 해설 상자 움직임 기능 정의
priority: high
labels: [기능 정의, 투자]
created: 2026-11-26
revised: 2026-12-03
status: in-progress
source: "짝 `BFF-REQ-057` · `SRV-REQ-063`"
---

## Summary

해설 상자 문장이 나타나는 동작을 정의한다.

상자가 화면에 들어올 때 문장이 차례로 나타난다.

---

## Feature Description

### 재생

| 항목 | 동작 |
|---|---|
| 시점 | 화면에 조금이라도 들어올 때 한 번 |
| 첫 화면(서버 HTML) | 다 보이는 상태 |
| 문장 | 아래 6px 에서 올라오며 0.12초 차례. 6번째 문장부터는 같은 시점 |
| 받아 쓰는 중 | 지연 없음 |
| 날을 바꿈 | 다시 재생 |
| 줄인 모션 | 이동 없이 투명도만 |
| 머리 그림 | 말풍선 그림 |

- 예: 상자가 패널 맨 아래에 있으면 스크롤해 내려왔을 때 재생한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
