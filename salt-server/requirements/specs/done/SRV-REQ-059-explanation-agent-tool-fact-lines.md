---
id: SRV-REQ-059
feature: F008
area: backend
kind: FUNC
title: "코치 > 해설 에이전트 > 도구 조회 · 사실 줄 기능 정의"
priority: medium
labels: [기능 정의, 코치]
created: 2026-11-18
revised: 2026-12-03
status: done
source: salt-forecast/requirements/specs/in-progress/FC-REQ-023-forecast-agent-tool-contract.md (FR-7 — "착수 시점에 서버 REQ 추가") · ADR-007 §1-2
---

## Summary

해설 에이전트가 쓰는 도구와 그 결과를 해설 재료 줄로 바꾸는 동작을 정의한다.

서버가 예측 데이터 계약(DB-REQ-045)에서 전망 카드, 이웃 종목, 사건 반응, 문서를 읽어 숫자와 출처가 붙은 줄로 만든다. 에이전트는 지금 켜져 있지 않아 사용자 화면의 해설에는 쓰이지 않는다.

---

## Feature Description

### 도구

| 도구 | 읽는 것 |
|---|---|
| `get_forecast_card` | 보여 줄 수 있는 전망 카드 |
| `get_neighbors` | 2홉까지의 이웃 종목 |
| `get_event_reactions` | 사건 뒤 반응 통계 |
| `get_documents` | 최근 30일 문서 |

- 종목은 `asset:kr:005930`, `asset:crypto:BTC` 모양으로 가리킨다.
- 행 수 상한은 SQL 에 둔다.

---

### 사실 줄

| 항목 | 동작 |
|---|---|
| 줄 내용 | 숫자, 출처 이름, 원문 주소(있으면), 시각 |
| 도구 하나의 줄 | 3줄까지 |
| 해설에 싣는 줄 | 8줄까지 |
| 전망 카드 | 채점 이력, 기준 대비, 빗나간 수가 모두 있을 때만 |
| 사건 반응 | 이 종목에 최근 일어난 사건만. 단타는 3일, 장기는 20일. 사건 날짜를 줄 앞에 적는다 |
| 이웃 | 같이 언급된 것이 3건 이상일 때만 |
| 문서 | 날짜는 일이 일어난 날 |
| 사건 이름 | 이름이 있는 종류만 메뉴에 올린다 |

| 사건 종류 | 이름 |
|---|---|
| `earnings`, `kr_earnings` | `실적 공시` |
| `buyback` | `자사주 공시` |
| `contract` | `공급 계약 공시` |
| `dividend` | `배당 공시` |
| `ir` | `기업설명회 공시` |
| `legal` | `소송 · 제재 공시` |
| `mna` | `인수 · 합병 공시` |
| `rights_offering` | `유상증자 공시` |
| `funding_long_crowded` | `선물 매수 쏠림` |
| `funding_short_crowded` | `선물 매도 쏠림` |
| `kimchi_cross_up` | `김치 프리미엄 상향 돌파` |
| `kimchi_cross_down` | `김치 프리미엄 하향 돌파` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-2 이 파일 · FR-3 SRV-REQ-116 · FR-4, FR-5, FR-6 SRV-REQ-117 · FR-7, FR-8 SRV-REQ-118
- **2026-11-18**: 구현(`feat/fc-req-023-agent-tools`)과 A/B 후 완료. 켜지 않음
- **2026-11-18**: 신규. `FC-REQ-023` FR-7 의 서버 REQ
