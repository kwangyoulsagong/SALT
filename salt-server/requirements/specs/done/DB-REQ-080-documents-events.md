---
id: DB-REQ-080
split_from: DB-REQ-045
feature: F008
area: db
kind: MIGRATION
title: 예측 > 에이전트 도구 계약 > 문서와 최근 사건 함수 스키마 정의
priority: medium
labels: [스키마 정의, 예측]
created: 2026-11-18
revised: 2026-12-03
status: done
source: salt-forecast/requirements/specs/in-progress/FC-REQ-023-forecast-agent-tool-contract.md (FR-1 · 2 · 6)
---

## Summary

종목에 닿은 문서와 최근 사건을 돌려주는 두 함수를 정의한다.

문서는 회사 공시가 먼저, 그다음 최신순으로 20건까지 오고, DART 접수번호가 있으면 공시 뷰어 주소가 붙는다. 최근 사건은 종류마다 가장 최근 하나다.

---

## Data Definition

### `forecast.f_agent_documents(entity_id, since, as_of, lim)`

| 반환 컬럼 | 설명 |
|---|---|
| `document` · `title` | 문서 id와 제목. 제목의 이어진 공백은 하나로 줄인다 |
| `predicate` | `mentions`(언급) 또는 `issued`(회사가 낸 공시) |
| `source_kind` · `confidence` | 출처와 확신 |
| `observed_at` · `available_at` | 일어난 시각과 알게 된 시각 |
| `source_url` | 원문 주소. 없으면 `NULL` |

| 규칙 | 값 |
|---|---|
| 최근 판정 | `observed_at > since` |
| 미래 자료 거르기 | `available_at <= as_of` |
| 언급 문서 | 관문 통과, 확신 0.5 이상 |
| 공시 | 그 종목을 상장한 회사의 `issued` |
| 순서 | 공시 먼저, 그다음 `observed_at` 최신순 |
| 개수 | `lim` 을 1~20 으로 자른다 |
| 원문 주소 | 관계 행의 값, 없으면 DART 접수번호로 `https://dart.fss.or.kr/dsaf001/main.do?rcpNo=…` |

### `forecast.f_agent_recent_events(entity_id, since, as_of)`

| 반환 컬럼 | 설명 |
|---|---|
| `event_kind` · `observed_at` · `available_at` | 사건 종류와 두 시각 |

| 규칙 | 값 |
|---|---|
| 대상 | 종목에 `affects` 로 닿은 사건(일정, 신호) |
| 기간 | `since` 뒤에 일어나고 `as_of` 까지 알게 된 것 |
| 중복 | 종류마다 가장 최근 하나 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2·6 DB-REQ-079 · FR-3·4 DB-REQ-080 · FR-5 DB-REQ-081. 짝 `FC-REQ-023`, 읽는 쪽 `SRV-REQ-059`
- **2026-11-18**: 처음 작성, 이웃 함수 성능 수정(`20261118200100`)
