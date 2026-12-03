---
id: FC-REQ-023
title: 예측 > 에이전트 > 도구 계약과 품질 평가 기능 정의
feature: F008
area: forecast
kind: FUNC
priority: medium
status: done
created: 2026-10-30
source: requirements/decisions/ADR-007-forecast-ontology-schema-owner.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

해설 에이전트가 읽는 도구 4종의 계약과 평가를 정의한다.

숫자는 채점된 통계가 내고 LLM 은 문장만 쓴다. 평가 결과 에이전트 해설은 켜지 않고, 계약과 측정 경로만 남아 있다.

---

## Feature Description

### 도구

| 도구 | 읽는 대상 |
|---|---|
| `get_forecast_card` | `v_forecast_card`(렌더 가능한 것만) |
| `get_neighbors` | `f_agent_neighbors`(서버 상한 2홉) |
| `get_event_reactions` | `v_agent_event_reactions`, 메뉴는 `f_agent_recent_events`. 인자는 (사건 종류, 종목 또는 시장) |
| `get_documents` | `f_agent_documents` |

- 모든 결과에 출처 종류와 시각이 있다. 원문 주소가 있는 원천은 주소도 준다(DART 는 접수번호로 만든다).
- 연결 품질 관문(FC-REQ-022-03)을 통과한 언급만 쓴다.

---

### 검증

| 항목 | 동작 |
|---|---|
| 숫자 | 도구 결과에 없는 숫자가 있으면 탈락 |
| 문장 | 금지어, 명령형, 인용 검사(SRV-REQ-059) |
| 개인 금액 | 보유 수량, 평단, 원화 손익은 프롬프트에 넣지 않는다 |
| 실패, 탈락, 비용 상한 | 기존 재료 해설이나 템플릿을 쓴다 |

---

### 평가 결과

| 비교 | 결과 |
|---|---|
| 템플릿 대 에이전트 | 20 : 0 |
| 운영 해설 대 에이전트 | 14 : 5 |
| 도구 사실만 더한 해설 대 에이전트(원인 분리) | 10 : 6 |

- 판정: 켜지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7 이 파일 (SRV-REQ-059, DB-REQ-045)
- **2026-12-02**: 허브 성능 시험 수정은 FC-REQ-031
- **2026-11-18**: 구현과 평가, 켜지 않음으로 done. FR-1, FR-2 를 함수와 출처 기준으로 정정
- **2026-10-30**: 작성
