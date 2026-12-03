---
id: SLICE-F004-SERVER-COACH-DETAIL
title: "투자 > 코치 리포트 > 서버 상세 조립 슬라이스"
priority: high
labels: [슬라이스, 서버]
created: 2026-09-23
revised: 2026-12-03
---

## Summary

코치 리포트 서버 상세의 슬라이스를 정의한다.

`GET /api/coach/detail` 이 저장된 마지막 추천, 성적, 위험, 후보, 익절 계획, 행동 기록, 제외 사실, 면책을 응답 하나로 조립한다. `profit-plan` 에는 `gapFromCurrent`, `behavior-coach` 에는 `factCode` · `params` 를 더한다.

---

## 범위

### 결정

| 항목 | 결정 |
|---|---|
| 저장 추천의 성적 | 종목 판단 성적을 빌려 오지 않는다. 연결 없는 추천은 게이트가 막고 200 으로 나머지 블록을 준다 |
| 게이트 기준 | 저장 추천은 표본 1 이상 통과. 종목 판단의 게이트와 합치지 않는다 |
| 같은 숫자 | 성적 표본, 가격선 거리, 익절 계산은 기존 화면과 같은 함수를 쓴다 |
| 조회 | GET 은 쓰기를 하지 않고 저장된 것만 모은다 |
| 성적 값 | `winRate` · `avgReturn` · `maxDrawdown` 은 값이 없을 수 있다 (표본 0 과 매핑 없음을 구분) |
| 후보 근거 | `candidates[].reasons` 는 빈 배열 |
| 제외 사유 | `excluded[].reasonCode` 는 `no_realtime_data` |

### 범위 밖

- 추천 생성의 202 · 429 · 생성 상태, 기본 모드
- 저장 추천 적중 규칙 변경
- BFF 와 화면 (BFF-REQ-023, FE-REQ-026)

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FR-1~9 · 16~18 (SRV-REQ-025) · FR-10~15 · 23 · 32 · 33 · 40~43 · 60~62 · 90 · 91 (SRV-REQ-024) 이 파일
- **2026-09-23**: 신규. 관련 FR-30(추가만) · FR-43 · DB-REQ-019 FR-45 · DB-REQ-013
