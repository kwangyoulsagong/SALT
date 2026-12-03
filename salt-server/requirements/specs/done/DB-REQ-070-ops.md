---
id: DB-REQ-070
split_from: DB-REQ-029
feature: F008
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
title: "전망 > forecast 스키마 > 시장 경고 · 뉴스 · 운영 점검 스키마 정의"
priority: high
labels: [스키마 정의, 전망]
created: 2026-09-23
revised: 2026-12-03
---

## Summary

거래소 경고, 수집 뉴스와 점수, 예측 운영 점검 표를 정의한다.

경고 기록과 뉴스는 받은 그대로 쌓고 고치지 않는다. 뉴스와 점검 표는 서버가 읽지 않는다.

---

## Data Definition

### 시장 경고

| 표 · 뷰 | 내용 |
|---|---|
| `market_warning_snapshot` | 키 `(symbol, fetched_at)`. `warning`(boolean), `cautions`(켜진 주의 종류 배열). UPDATE 막음 |
| `v_market_warning` | 종목별 최신 한 행 |

---

### 뉴스

| 표 | 내용 |
|---|---|
| `news_item` | 키는 정리한 URL 의 해시. 원천, 언어, 제목, 요약 500자, URL, 제목 키, 발행 시각, 처음 받은 시각. 본문 없음. UPDATE 막음 |
| `news_score` | 키 `(item_id, model_version)`. 종목 배열, 사건 종류 배열, 부정 여부, 긍정 · 중립 · 부정 확률, 점수, 채점 시각. UPDATE 막음 |

---

### ops_check

| 컬럼 | 설명 |
|---|---|
| `as_of`, `subject` | 기본키. `as_of` 는 정시로 내림 |
| `status` | `ok`, `overdue`, `failed`, `never`, `late`, `missing`, `due` |
| `last_ok_at`, `detail`, `checked_at` | 마지막 성공, 오류 종류와 지난 시간(원문 없음), 점검 시각 |

- 인덱스 `(subject, as_of DESC)`. 보존 90일.

---

### 만들지 않은 것

- DB 쓰기 계정 분리는 배포 환경이 정해질 때 한다.
- 개념 관계를 담는 표(`entity`, `relation`, `fact`)는 이 스키마 정의에 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-029 의 Changelog 에 대응표가 있다
