---
id: FC-REQ-054
split_from: FC-REQ-022
title: 예측 > 온톨로지 > 엔티티 연결 품질 기능 정의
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

뉴스와 공시의 종목 연결 품질을 재고 관문으로 거르는 동작을 정의한다.

주 1회 정밀도와 재현율을 다시 채점해 `ontology_quality_gate` 에 쓰고, 통과한 시장의 연결만 에이전트 도구가 읽는다.

---

## Feature Description

### 연결 규칙

| 항목 | 동작 |
|---|---|
| 원천 연결 | 제목이 받칠 때만 확신 1.0 |
| 확인 | 같이 나온 말로 확인, 해소 못하면 버린다 |
| 제외 | 이름 경계, 출처 꼬리, 목록 제목, 충돌 이름은 더하지 않는다 |
| 사용 문턱 | 확신 0.5 이상 언급만 |

---

### 품질 관문

| 항목 | 값 |
|---|---|
| 라벨 | 350건(규칙 고른 표본 200, 홀드아웃 150). 문서 id 와 정답만 `reports/o2-labels-2026-11-16.tsv` |
| 기준 | 정밀도 0.9, 재현율 0.7 |
| 홀드아웃 결과 | 국내 0.987 / 0.875, 코인 1.000 / 0.957 |
| 저장 | `ontology_quality_gate`(시장별 정밀도, 재현율, 통과). dry-run 은 0행 |
| 리포트 | 주 1회 `ontology_quality`, 이름 충돌 목록 포함('대상', '한화', 'SK' 등) |

- 라벨은 사람 검수를 아직 받지 않았다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4, FR-7 이 파일 · FR-5~6, FR-16 FC-REQ-053 · FR-10~12 FC-REQ-054 · FR-13~15 FC-REQ-055 · FR-17, FR-18 추가 안 함
