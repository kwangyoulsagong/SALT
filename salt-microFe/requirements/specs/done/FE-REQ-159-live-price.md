---
id: FE-REQ-159
split_from: FE-REQ-038
feature: F008
area: fe
kind: FUNC
title: "투자 > 종목 상세 > 머리 > 실시간 가격 줄 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
---

## Summary

코인 상세 머리 가격 줄의 실시간 갱신 동작을 정의한다.

가격과 전일 대비는 서버 값으로 먼저 보이고, 실시간 시세가 오면 바뀌면서 가격 아래 2px 밑줄이 오른 방향 색으로 한 번 스친다.

---

## Feature Description

### 값

| 상태 | 결과 |
|---|---|
| 첫 화면 | 서버가 받은 가격 · 변동률(첫 HTML 에 포함) |
| 실시간 값이 옴 | 가격 · 변동률을 바꾼다 |
| 서버 값 없음 | 값이 올 때까지 비운다 |

---

### 변동률 표시

| 경우 | 표시 |
|---|---|
| 오름 | `+1.23%`, `special.up` |
| 내림 | `−1.23%`, `special.down` |
| 반올림해 0 | `0.00%`, `desk.text2` |

---

### 밑줄

| 항목 | 동작 |
|---|---|
| 때 | 가격이 직전과 다를 때 한 번 |
| 색 | 올랐으면 `special.up`, 내렸으면 `special.down` |
| 모양 | 가격 아래 2px, 서서히 사라진다 |
| 줄인 모션 | 보이지 않는다 |

- 상세에 있는 동안 브라우저 탭 제목과 파비콘도 이 종목의 같은 값을 쓴다.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-038 의 FR-12 가 이 파일
- **2026-09-24**: 머리 가격 · 변동률 실시간 추가
