---
id: QA-001
area: global
kind: QA
title: "QA > 로그인 > 실계정 확인 기능 정의"
priority: high
labels: [기능 정의, QA]
created: 2026-09-30
revised: 2026-12-03
source: "2026-09-30 REQ 감사 — 체크리스트 28개의 \"언제 닫히나\" 가 날짜 · REQ 없이 \"로그인 QA(사용자)\" 로만 적혀 있었다(pr-convention §2: 비면 잊힌 것)"
---

## Summary

로그인한 상태에서만 확인할 수 있는 항목의 확인 절차를 정의한다.

초대 코드로 만든 임시 계정이 별도 서버(4020)와 BFF(4011)에 실로그인해 시나리오를 돌리고, 결과를 이 문서와 원래 체크리스트에 적는다.

---

## Feature Description

### 준비

| 항목 | 동작 |
|---|---|
| 계정 | 초대 코드로 임시 계정을 만들고 소유자 목록에 넣는다 |
| 서버 | 같은 코드와 DB 의 별도 서버(워커 없음)와 BFF |
| 데이터 | API 로 투자금, 위험 설정, 거래를 넣는다 |
| 끝 | 앱의 삭제 경로로 계정을 지운다 |

### 시나리오

| # | 대상 | 확인 | 상태 |
|---|---|---|---|
| Q-1 | 서버, BFF, 화면의 인증 왕복 | 각 경로 200, 오류 문구 없음, 값이 서버 응답과 같음 | 닫힘 |
| Q-2 | 거래 폼 저장, 투자금 저장 | 새로고침 뒤에도 남음, 부족분 전환 | 닫힘 |
| Q-3 | size-check 와 복기 첫 조회 성능 | p95 서버 200ms, BFF 20ms 이내 | 닫힘 (2.8ms, 3.1ms, 복기 13ms) |
| Q-4 | 거래 입력 30초(5회 평균), 200% 확대, 색맹 | 깨짐 없음, 색만으로 구분하지 않음 | 일부 남음 |
| Q-5 | 알트 보유 계정, 투자유의 종목 상세 | 문구와 막힘이 설명대로 | 닫힘 |
| Q-6 | 판단 유형 표본 20 이상 | 판단 카드와 3종 고지가 같이 열림 | 표본이 쌓인 뒤 |

- 휴대폰 실기기 시나리오 Q-7~9 는 QA-001-02 에 있다.

### 아직 닫히지 않은 항목

| 항목 | 닫히는 때 |
|---|---|
| 1280, 1440 화면의 200% 확대. 768 미만 안내가 나온다 | 안내를 유지할지 정한 뒤 (FE-REQ-043) |
| 입력 30초 측정 | 사람이 5회 잰 뒤 |
| 해설 문장 스트림(실 LLM) | LLM 몫이 있는 날 |
| Q-6 | 판단 유형 표본 20 이상 |
| 색 대비 | 기존 토큰 값은 바꾸지 않는다 |

### 결과 기록

| 항목 | 동작 |
|---|---|
| 이 문서 | 시나리오 상태를 고친다 |
| 원래 체크리스트 | 해당 행에 결과를 덧붙인다. 행을 지우지 않는다 |

### 원래 체크리스트

| 체크리스트 | 행 |
|---|---|
| `bff/requirements/reports/checklists/BFF-REQ-037.md` | 1 |
| `bff/requirements/reports/checklists/BFF-REQ-038.md` | 7 |
| `bff/requirements/reports/checklists/BFF-REQ-039.md` | 2 |
| `bff/requirements/reports/checklists/BFF-REQ-041.md` | 2 |
| `requirements/reports/checklists/F008-slice23-positioning.md` | 2 |
| `requirements/reports/checklists/F009-slice1-plan-sizing.md` | 1 |
| `requirements/reports/checklists/F009-slice2-realized-vol.md` | 1 |
| `requirements/reports/checklists/F009-slice3-trade-form.md` | 2 |
| `requirements/reports/checklists/F009-slice4-adherence-mirror.md` | 1 |
| `requirements/reports/checklists/F009-slice5-mirror-screen.md` | 2 |
| `requirements/reports/checklists/F009-slice6-monthly-review.md` | 2 |
| `requirements/reports/checklists/F009-slice7-streak-timeofday.md` | 4 |
| `requirements/reports/checklists/F010-slice0-scorecard-integrity.md` | 2 |
| `requirements/reports/checklists/F010-slice2-regime-vol.md` | 1 |
| `requirements/reports/checklists/F010-slice3-judgment-screen.md` | 2 |
| `requirements/reports/checklists/F010-slice5-target-weight.md` | 1 |
| `requirements/reports/checklists/F010-slice6-independent-data.md` | 1 |
| `requirements/reports/checklists/F010-target-weight-v2.md` | 1 |
| `salt-microFe/requirements/reports/checklists/FE-REQ-026.md` | 1 |
| `salt-microFe/requirements/reports/checklists/FE-REQ-038.md` | 3 |
| `salt-microFe/requirements/reports/checklists/FE-REQ-039.md` | 9 |
| `salt-microFe/requirements/reports/checklists/FE-REQ-040.md` | 4 |
| `salt-microFe/requirements/reports/checklists/FE-REQ-042.md` | 2 |
| `salt-microFe/requirements/reports/checklists/FE-REQ-043.md` | 1 |
| `salt-server/requirements/reports/checklists/SRV-REQ-024.md` | 4 |
| `salt-server/requirements/reports/checklists/SRV-REQ-025.md` | 1 |
| `salt-server/requirements/reports/checklists/SRV-REQ-037.md` | 1 |
| `salt-server/requirements/reports/checklists/SRV-REQ-038.md` | 9 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: Q-1~6 이 파일 · Q-7~9 QA-001-02
- **2026-11-17**: 1회차. Q-1·2·3·5 닫음, Q-4 일부, Q-6 남음. 국내 머리 지표 열 어긋남 수정(FE-REQ-041, FE-REQ-064). 화면에서 은퇴한 목표 비중, 쏠림, 가격 범위는 HTTP 만 확인(`be959e5f`). 결과를 체크리스트 31개에 덧붙임
- **2026-09-30**: 초판
