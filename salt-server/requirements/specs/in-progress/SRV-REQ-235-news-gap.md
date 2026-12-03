---
id: SRV-REQ-235
split_from: SRV-REQ-057
feature: F017
area: server
kind: FUNC
title: "뉴스 > 잠든 날 기사 메우기 기능 정의"
priority: high
labels: [기능 정의, 뉴스]
created: 2026-11-10
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md (v2 FR-8)
---

## Summary

컴퓨터가 잠든 날의 한글 기사를 날짜 검색으로 다시 받는 동작을 정의한다.

마지막 성공 수집이 2시간 넘게 지났으면 그 하루 전부터 오늘까지를 하루씩 다시 찾는다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 조건 | 마지막 성공 수집이 2시간 넘음 |
| 범위 | 마지막 성공 하루 전부터 오늘까지(UTC). 최대 14일 전 |
| 기록 없음 | 메우지 않는다 |
| 검색 | 한글 검색 피드 10개를 `키워드 after:그날 before:다음날` 로 |
| 상한 | 검색어와 날마다 100건. 요청 사이 1초 |
| 저장 | 정기 수집과 같은 경로. 주소가 같으면 한 번 |
| 받은 시각 | 지금. 소급하지 않는다 |
| 마지막 성공 갱신 | 메우기 실패가 없을 때만 |
| 순서 | 정기 수집 전에 판정하고, 메우기는 기다리지 않는다 |

- 영어 매체 RSS 3개는 날짜 검색이 없어 메우지 못한다.
- 예: 하루치 검색 10번, 10~13초, 465건 중 DB 에 없던 기사 266건.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-8 이 파일
