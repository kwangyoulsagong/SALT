---
id: SLICE-F004-SERVER-SCOREBOARD
title: 루트 > 코치 > 판단 성적표 서버 슬라이스
priority: high
labels: [슬라이스, 서버]
created: 2026-09-23
revised: 2026-12-03
---

## Summary

신호 유형별 판단 성적표를 서버에서 여는 슬라이스를 정의한다.

`GET /api/coach/scoreboard` 와 `GET /api/signal-performance?groupBy=signalType` 이 같은 그룹 표를 준다. 로컬에서 판단 렌더 경로를 확인할 표본 시드 도구가 함께 있다.

---

## 범위

### 내용

| 대상 | 내용 |
|---|---|
| 그룹 | 키는 `<mode>.<action>` 이고 관찰 기간은 그룹마다 자기 값이다 (SRV-REQ-024, SRV-REQ-025) |
| 표본 | 판단 스냅샷의 확정 값에서 온다. 표본이 모자라면 `lowSample` 과 `insufficient_data` 를 준다 |
| 분포 | `returnDistribution` 6구간과 사분위수, `hits` 와 `misses` 를 같은 비중으로 준다 |
| 구간 경계 | 한 곳의 배열이 정한다. SQL 과 정책 함수가 같은 구간을 고른다 |
| 하위 호환 | `groupBy` 가 없으면 응답이 바뀌지 않는다 |
| 시드 | `npm run judgments:seed`, `npm run judgments:seed:clear`. 적중 판정은 실제 판정 함수를 부른다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: SRV-REQ-025 FR-15·53 · SRV-REQ-024 FR-30·31·35·36(그룹 경로)·160·161 이 파일
- **2026-09-23**: 처음 작성
