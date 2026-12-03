---
id: PLAN-AI-WORKBENCH
title: 투자 > AI 투자 워크벤치 > 전체 구성 슬라이스
priority: medium
labels: [슬라이스, 투자]
created: 2026-09-24
revised: 2026-12-03
status: 제안, 일부 구현
---

## Summary

AI 투자 워크벤치의 구성, 공통 데이터 계약, 단계를 다루는 슬라이스를 정의한다.

종목을 열면 "무엇이 달라졌나, 투자 논리는, 무엇이 논리를 깨나, 내 자산 영향은, 과거에도 맞았나"를 한 흐름으로 읽는다. 첫 화면은 오늘의 판단 메모이고 그 아래 근거, 반론, 시나리오, 내 위험, 검증 성적을 펼친다. 공분산 위험 기여와 CVaR(F009 슬라이스 9), 사전등록, 판단 원장, 신선도 게이트(F010)만 구현돼 있고 나머지는 제안이다.

---

## 범위

### 원칙

| 항목 | 규칙 |
|---|---|
| 지위 | F004, F008 의 확장 제안. 새 기능 ID 나 ADR 이 아니다 |
| 숫자와 문장 | 숫자는 서버와 예측, 문장은 LLM. LLM 계산은 쓰지 않는다 |
| 전망 | 소유자 권한을 따른다 |
| 주문 | 자동 주문과 계좌 API 키 없음 |
| 자료 부족 | 관망을 지어내지 않고 `판단 보류`, 부족한 자료, 재점검 시점을 보인다 |
| 판단 공유 | 코치, 해설, 변동 범위, 사건이 같은 판단 스냅샷을 쓴다 |

### 대상별 스펙

| 대상 | 파일 |
|---|---|
| 리서치 메모 | `ai-investment-workbench-design.p02-research-memo.md` |
| 포트폴리오 위험 지도 | `ai-investment-workbench-design.p03-portfolio-risk.md` |
| 투자 금액 시뮬레이터 | `ai-investment-workbench-design.p04-amount-simulator.md` |
| 비용 후 성과 연구실 | `ai-investment-workbench-design.p05-performance-lab.md` |
| 사건과 투자 논리 모니터 | `ai-investment-workbench-design.p06-event-monitor.md` |
| 판단 기록과 성과 귀속 | `ai-investment-workbench-design.p07-decision-record.md` |

### 데이터 객체

| 객체 | 필수 내용 |
|---|---|
| AssetIdentity | 자산 ID, 자산군, 거래소, 호가 통화, 주식 고유번호 또는 체인과 컨트랙트. 티커만으로 잇지 않는다 |
| EvidenceSnapshot | ID, 자산 ID, 관측, 공개, 수집 시각, 원문 URL, 문서 해시, 수정 버전, 공급자, 사용 범위 |
| VerifiedFact | ID, 지표명, 값, 단위, 부호, 대상 기간, 연결 또는 별도 기준, 근거 ID, 충돌이나 누락 상태 |
| ResearchMemo | 스냅샷 ID, 기간, 주장, 반론, 무효화 조건, 사실 ID, 모델과 프롬프트 버전, 생성과 만료 시각 |
| RiskSnapshot | 포트폴리오 ID와 버전, 기준 통화와 시각, 포함과 제외 자산, 가격 커버리지, 계산 가정, 결과 |
| StrategyExperiment | 데이터와 전략 버전, 실험 번호, 학습, 검증, 시험 구간, 기준 전략, 비용 모형, 성과와 신뢰구간 |
| DecisionSnapshot | 판단 시각, 자료 스냅샷, 보유 버전, 기간, 제안이나 보류, 이유, 제약, `sampleOrigin` |
| DecisionOutcome | 원 판단 ID, 성숙 시각, 결과 관측 시각, 평가 방식, 비용, 순성과, 기준 대비 차이 |

- 응답 공통 값은 `asOf`, `horizon`, `currency`, `sourceRefs`, `dataQuality`, `modelVersion`, `status`, `limitations`.
- 상태는 `ready | partial | insufficient_data | stale | unvalidated | unavailable`. 결측을 0 으로 쓰지 않는다.

### 제안 경로

| 요청 | 동작 |
|---|---|
| `POST /api/coach/research` | 자산, 기간, 질문으로 작업 생성. 202 와 `jobId` |
| `GET /api/coach/research/:jobId` | 작업과 결과 조회. 권한 확인 |
| `GET /api/coach/research/:jobId/events` | 수집, 검증, 조립 단계 SSE. 검증하지 않은 LLM 원문은 보내지 않는다 |
| `GET /api/coach/portfolio-risk` | 보유 버전의 위험 결과 |
| `POST /api/coach/scenarios` | 조건과 보유 자료로 가상 비교 |
| `GET /api/coach/decision-history` | 본인 판단과 결과 목록 |

- 기존 해설은 서버 스냅샷 ID 참조 방식으로 옮기고, 이전 버전의 본문 사실은 신뢰 자료로 받지 않는다.

### 코드 위치

| 영역 | 몫 |
|---|---|
| 예측 | 수집, 시점 고정, 특성, 통계, 전략 평가 |
| 서버 `coach` | 자료 조립, 사용자 제약, 판단 게이트, 리서치 작업, 위험 계산. DB 변경은 `salt-server/prisma` |
| BFF | 응답 조립, SSE, 부분 실패 격리. 재계산하지 않는다 |
| 프론트 | `entities/coach` 타입과 표시, `features` 입력과 실행, `widgets/symbol-analysis` 통합 |

### 단계

| 단계 | 범위 | 끝 조건 |
|---|---|---|
| A | 신뢰성 수정 | 출처, 기간, 성과 정의가 맞고 재현 문제를 막는다 |
| B | 사실과 판단 기록, BTC 와 ETH 리서치 | 원문 클릭, 보류, 대체, 권한 확인 |
| C | 위험 지도와 시나리오 | 단위, 현금, 상관, 갭 손실 검사 |
| D | 전략 연구실과 모의 운용 | 재현 가능한 평가와 `우위 미확인` 표시 |
| E | 사건 변화와 주식 공시 분석 | 공시, 기업행위, 라이선스 준비 |
| F | 방향과 기대손익 확장 | 표본 밖 검증 뒤 소유자에게만 |

순서는 의존 관계이며 일정이 아니다.

### 운영 기준

| 항목 | 기준 |
|---|---|
| 사용자 입력 | 손실 한도, 현금 필요, 기간이 없으면 금액 제안을 보류 |
| 공급자 장애 | 마지막 정상 결과의 기준 시각, 만료, 제외 자료를 표시 |
| 예산 | 요청당 검색, 문서, 토큰 예산, 중복 요청 합치기, 취소 전파, 재시도 상한 |
| 관측 | 메모 비용, p50, p95, 근거 오류율, 보류율, 사용자 수정률 |
| 회귀 평가 | 문장 자연스러움보다 종목, 기간, 단위, 부호 일치 |
| 새 전략 성적이 나쁨 | 리서치와 위험 화면은 두고 매매 우위는 표시하지 않는다 |

근거는 `requirements/reports/feature-audits/2026-09-24-ai-investment-deep-research.md`.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: W01 p02, W02 p03, W03 p04, W04 p05, W05 p06, W06 p07, F004, F008, F009, F010, C01~C06 은 이 파일
- **2026-09-24**: 설계 초안. 외부 조사 요구사항 추가
- **2026-10-29**: 공분산 위험 기여, CVaR, 사전등록, 판단 원장, 신선도 게이트 구현 표시
