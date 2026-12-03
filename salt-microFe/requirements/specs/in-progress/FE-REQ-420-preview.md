---
id: FE-REQ-420
split_from: FE-REQ-064
feature: F017
area: frontend
kind: UI
title: "투자 > 시장 목록 > 미리보기 > AI 판단 영역 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

시장 목록 오른쪽 미리보기의 AI 영역 UI를 정의한다.

원인 칸과 하루 시나리오, 성적 한 줄, `자세히 보기` 링크가 보이고 차트에 틀리는 선이 그어진다.

---

## Layout Explanation

### 원인

| 요소 | 값 |
|---|---|
| 제목 | `왜 움직였나` |
| 로딩 | 3줄 로딩 자리 |
| 실패 | `원인 칸을 지금 불러오지 못했어요` |
| 로그인 전 | 숨김 |

---

### 시나리오

| 요소 | 값 |
|---|---|
| 제목 | `다음 시나리오 · 1일 · 과거 실제 결과`. 값이 없으면 출처를 뺀다 |
| 숫자 | 1일 큰 숫자와 막대(`FE-REQ-414`) |
| 성적 | `이 판단 · 100번 중 n번 맞음 · 늘 같은 쪽 m번` |
| 차트 | 틀리는 선 |
| 링크 | `자세히 보기` + 오른쪽 셰브론 |

| 상태 | 표시 |
|---|---|
| 로딩 | 5줄 로딩 자리 |
| 로그인 전 | 로그인 안내, 최소 높이 160px |
| 실패 | `패널을 지금 불러오지 못했어요 — 잠시 뒤 다시 열어 주세요` |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-12
