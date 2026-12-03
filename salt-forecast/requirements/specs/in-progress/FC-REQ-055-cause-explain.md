---
id: FC-REQ-055
split_from: FC-REQ-022
title: 예측 > 온톨로지 > 원인 설명 채점 기능 정의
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

사실, 근거, 원인 후보, 결과의 연결과 원인 설명 채점을 정의한다.

가장 유력하다고 한 원인 종류가 뒤의 등락과 같은 방향이었는지 `cause-explain@1` 로 앞으로만 채점한다.

---

## Feature Description

### 네 층

| 층 | 표 | 내용 |
|---|---|---|
| 사실 | `fact` | 등락, 몫(원인 스냅샷) 등 |
| 근거 | `evidence` | 사실과 비교(평소 대비, 업종 대비, 반응 창) |
| 원인 후보 | `cause_candidate` | 사건, 근거 묶음, `strength` |
| 결과 | `outcome` | 시장 대비 1, 5봉 |

- 원인 후보와 결과는 서버가 조립한 것의 사본이다(SRV-REQ-053).
- 사건은 종목에 `affects`, 종목은 업종에 `belongs_to` 로 잇고, 후보와 결과는 같은 종목·거래일로 잇는다.

---

### 채점

| 항목 | 값 |
|---|---|
| 사전등록 | `cause-explain@1` |
| 작업 | `cause_explain`(매일) |
| 비교 | 원인 종류 대 업종 몫만의 설명 |
| 판정 날짜 | 2027-01-15, 02-14, 03-16 |
| 저장 | `cause_explain_test` |

- 기업집단 소속, 임원 매수 같은 새 원인 후보는 넣지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4, FR-7 이 파일 · FR-5~6, FR-16 FC-REQ-053 · FR-10~12 FC-REQ-054 · FR-13~15 FC-REQ-055 · FR-17, FR-18 추가 안 함
