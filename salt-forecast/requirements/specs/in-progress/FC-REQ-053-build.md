---
id: FC-REQ-053
split_from: FC-REQ-022
title: 예측 > 온톨로지 > 원천 적재 기능 정의
feature: F008
area: forecast
kind: DATA
priority: high
status: in-progress
created: 2026-10-30
source: requirements/decisions/ADR-007-forecast-ontology-schema-owner.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

`ontology_build` 가 기존 원천을 그래프에 적재하는 동작을 정의한다.

새로 수집하지 않고 이미 있는 데이터로 엔티티와 관계를 만든다. 다시 적재해도 행이 늘지 않는다.

---

## Feature Description

### 원천

| 원천 | 결과 |
|---|---|
| 종목 마스터 | 자산, 회사 `listed_as`, 업종과 시장 `belongs_to`, 별칭. 바뀌면 옛 관계를 닫는다 |
| 코인 이름 | 자산과 별칭 |
| 원인 스냅샷 | 사실, 근거, 원인 후보, 결과 |
| DART 공시 목록 | 회사 `issued` 문서, 문서 `mentions` |
| 국내 시황·공시 제목, 코인 기사 | `mentions`(관련 종목 1/n 확신) |
| 일정 사건, 반응 통계, 쏠림 신호, β, σ | `affects` 와 사실 |
| 거래소 경보, 종목 상태 | 바뀔 때만 |
| 공시·기사 추출 사실, 환율, 금리, 지수, 공포탐욕, 스테이블코인, 온체인(입출금 제외) | 사실. `available_at` 은 각 원천의 시점 |
| 투자자 동향, 프로그램 매매 | 사실 |

- 코인의 고빈도 시계열은 복제하지 않는다.
- 문서 id 는 서버 사실 id 와 같다.
- 연결하지 못한 심볼은 `unresolved` 로 남긴다.
- 실행: `ops/daily.sh` 의 `ontology_build`.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4, FR-7 이 파일 · FR-5~6, FR-16 FC-REQ-053 · FR-10~12 FC-REQ-054 · FR-13~15 FC-REQ-055 · FR-17, FR-18 추가 안 함
