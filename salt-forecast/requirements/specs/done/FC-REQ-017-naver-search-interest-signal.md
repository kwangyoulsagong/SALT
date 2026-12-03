---
id: FC-REQ-017
title: 예측 > 독립 데이터 > 네이버 검색 관심 기능 정의
feature: F010
area: forecast
kind: FUNC
priority: high
created: 2026-10-06
source: pm/requirements/specs/in-progress/FEATURE-010-judgment-ledger-rule-check.md 기능 요구 7 · 리서치 §7-4 · §7-6 5
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

네이버 데이터랩 검색 관심 수집과 `search-interest@1` 판정을 정의한다.

판정 결과는 근거 없음이라서 지금은 증분 수집을 꺼 두었다(`ops/daily.sh` 에 `ingest_search` 단계가 없다).

---

## Feature Description

### 수집

| 항목 | 동작 |
|---|---|
| 원천 | NAVER API HUB `POST /search-trend/v1/search` |
| 키 | 헤더에만 싣는다. 오류와 로그에 남기지 않는다 |
| 401, 403 | 나머지 종목을 중단하고 전체 실패로 적는다 |
| 값 범위 | 0~100 밖이면 실패 |
| 시각 | `observed_at` 은 그날 00:00 KST, `available_at` 은 +48시간 |
| 요청 | 키워드 하나에 요청 하나. 처음 보는 종목은 전 기간 백필, 있는 종목은 증분 |
| 상한 | 한 번에 400요청 |
| 키 없음 | 건너뛴다 |

- 증분은 60일을 겹쳐 받아 중앙 비로 잇는다. 겹침이 28일 미만이거나 비 흩어짐이 25%를 넘으면 거부한다.

---

### 신호와 판정

| 항목 | 값 |
|---|---|
| 신호 | 최근 7일 ÷ 앞 28일(같은 시계열 안의 비율만) |
| H1 | BTC 검색 급증 뒤 7일(양측) |
| H2 | 알트 검색 급증 뒤 7일 BTC 대비(단측 음) |
| 보정 | BY-FDR, 최소 104주 |
| 결과 | H1 IC −0.031 [−0.127, +0.079], H2 −0.034 [−0.075, +0.007] p 0.060. 둘 다 근거 없음 |

- 리포트: `reports/search-interest-search-interest-1-2026-10-06.md`.
- 규칙과 화면은 바뀌지 않는다.
- 등록 문서의 엔드포인트와 다르게 HUB 이관 호스트를 쓴다. 본문과 응답 모양은 같고 신호, 지평, 판정은 등록 그대로다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~6 이 파일
- **2026-12-02**: 원천 상태를 부분 실패 규칙으로(FC-REQ-030)
- **2026-11-12**: 리포트 날짜를 KST 로
- **2026-11-02**: `.env.example` 안내 한 줄
- **2026-10-06**: 작성, 근거 없음으로 증분 끔(`3c43b4c`, `e34fb68`, `8dc99cd`)
