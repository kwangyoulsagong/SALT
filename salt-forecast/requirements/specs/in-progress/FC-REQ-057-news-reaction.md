---
id: FC-REQ-057
split_from: FC-REQ-028
title: 예측 > AI 코치 > 소식 반응과 사건 창 기능 정의
feature: F017
area: forecast
kind: DATA
priority: high
created: 2026-11-09
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

소식 종류별 과거 반응과 사건 반응 창을 정의한다.

공시, 시황 제목, 코인 뉴스를 규칙 사전으로 분류해 같은 종류의 과거 초과 반응과 선반영을 낸다. LLM 분류는 쓰지 않는다.

---

## Feature Description

### 소식 반응 `news-reaction@2`

| 항목 | 값 |
|---|---|
| 분류 | 부분 문자열 사전(서버와 공용 사례 표). 모르면 `other` |
| 출처 | 공시, 시황, 코인 뉴스를 따로 센다 |
| 시장 몫 | 국내 `KR-EW`, 코인 업비트 원화 동일가중 |
| 평소 | 같은 종목 풀의 초과 수익 > 0 비율 |
| 지평 | 1, 5봉. 선반영 5봉, 쿨다운 5봉 |
| 문턱 | 유효 n 30, 날 20, Holm 0.05 |
| 실행 | `news_reaction`(매일) |

---

### 사건 창 `event-window@2`

| 항목 | 값 |
|---|---|
| 창 | −20일, −5일, −1일, 0, +30분, +1일, +5일 누적 초과 등락 |
| 선반영 | 발표 전 5일, 20일. 삼분위(low, mid, high)별 뒤 1, 5일 분포 |
| DART 게시 시각 | 처음 본 시각과 접수일 끝 중 이른 쪽 |
| 저장 | `event_window`, `event_window_stat` |
| 실행 | `event_window`(매일, `news_reaction` 뒤) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-0, FR-2, FR-7 이 파일 · FR-1, FR-4 의 단타 채점 FC-REQ-056 · FR-3, FR-8 FC-REQ-057 · FR-4 점검 채점, FR-5, FR-6 FC-REQ-058 · FR-9~12 FC-REQ-059
