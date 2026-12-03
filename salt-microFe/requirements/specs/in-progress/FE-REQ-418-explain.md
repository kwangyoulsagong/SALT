---
id: FE-REQ-418
split_from: FE-REQ-064
feature: F017
area: frontend
kind: UI
title: "투자 > 종목 상세 > AI 시나리오 패널 > AI 해설 상자 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

패널 안 AI 해설 상자의 UI를 정의한다.

제목과 말풍선 그림 아래에 해설 문장이 하나씩 나타나고, 문장 끝에 출처 이름 칩이 붙는다.

---

## Layout Explanation

### 해설 상자

#### 머리

| 대상 | AI가 쓴 글 | 사실을 옮긴 글 |
|---|---|---|
| 제목 | `AI 해설` | `해설` |
| 보조 | `위 사실만으로 쓴 문장` | `모은 사실을 그대로 옮긴 문장` |

#### 문장

| Property | Value |
|---|---|
| 출처 | 문장 끝 이름 칩. 원문 주소가 있으면 새 창 링크 |
| 등장 | 아래 6px에서 올라오며 나타남 |
| 간격 | 120ms, 다섯째 문장부터는 같이 |
| 성적, 틀렸던 때 문장 | 상자에 넣지 않는다 |

#### 상태

| 상태 | 표시 |
|---|---|
| 이전 해설 | `{M월 D일 HH:MM}에 쓴 해설이에요 — 그 뒤 들어온 숫자 · 소식은 아직 반영 전이에요` |
| 쓰는 중 | 점 + `AI 가 위 사실로 해설을 쓰고 있어요` |
| 연결 끊김 | `지금은 연결이 끊겨 있어요 — 연결되면 이어서 써요` |
| 해설 없음 | `해설을 지금 불러오지 못했어요` |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10
