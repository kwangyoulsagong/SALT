---
id: SRV-REQ-228
split_from: SRV-REQ-053
feature: F017
area: server
kind: FUNC
title: "코치 > 회사 사정과 사실 추출 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

회사 사정 네 항목과 한 줄, 그 재료가 되는 원문 사실 추출을 정의한다.

공시와 기사 원문에서 사실만 뽑아 저장하고, 좋은 점만 싣지 않는다.

---

## Feature Description

### 회사 사정

| 항목 | 동작 |
|---|---|
| 항목 | `earnings`, `today`, `sector`, `concern` 과 `summary` |
| 출처 | 항목마다 출처와 날짜 |
| 창 | 7일, 90일, 365일. 한 사실은 한 항목 |
| `concern` | 재료가 있으면 늘 싣는다. 연체율, 부채, 소송, 실적 하향 |
| 재료 없음 | `확인된 공시가 아직 없어요` |
| 한 줄 | 서버 규칙. 가장 최근 날의 숫자 있는 공시를 나열 |
| 재료가 부족 | `defect` 와 `source_not_collected` |

### 사실 추출

| 항목 | 동작 |
|---|---|
| 뽑는 것 | `who`, `what`, `amount`, `unit`, `compared_to`, `when`, 종류 |
| 원천 | 매체 RSS 원문과 공시 원문. 포털 검색을 거친 글은 제외(`SRV-REQ-058`) |
| 검사 | 숫자와 단위를 원문과 대조. 없으면 버린다. 문장은 저장하지 않는다 |
| 종류 | 사전 먼저. 못 맞추면 `other` |
| 모델 | 로컬 CLI, 대체 Gemini |
| 하루 상한 | 해설 210, 한 줄 240, 추출 300 순서 몫 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-12, FR-14 이 파일
