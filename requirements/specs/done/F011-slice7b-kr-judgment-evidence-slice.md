---
id: SLICE-F011-7B-KR-JUDGMENT-EVIDENCE
title: 루트 > 판단 > 국내 판단 근거 슬라이스
priority: high
labels: [슬라이스, 루트]
created: 2026-10-26
revised: 2026-12-03
---

## Summary

국내 판단 근거를 모의 성적으로 채우는 슬라이스를 정의한다.

라이브 표본이 모자란 동안 같은 규칙을 서버 5년 일봉에 되돌려 채점한 모의 성적을 라벨과 함께 보인다. 라이브 성적과 합치지 않는다.

---

## 범위

### 표시 규칙

| 항목 | 값 |
|---|---|
| 대상 | 국내만 |
| 라이브 표본 20 이상 | 라이브 |
| 그 밖 | 백테스트. 표본 20 이상이고 판단 달 12 이상 |
| 해설, 성적표 | 라이브만 |
| 백테스트 실행 | 서버 스크립트가 운영 규칙 코드를 그대로 부른다 |
| 기준 대비 | 후보와 피하기의 초과 적중률은 같은 표본 풀의 기저율과 비교한다 |

### 영역

| 영역 | 내용 |
|---|---|
| 서버 | 사전등록, 백테스트, 출처 선택, 기저율 풀 (SRV-REQ-040, SRV-REQ-024) |
| BFF | `sampleOrigin` 전달 (BFF-REQ-040, BFF-REQ-024) |
| 프론트 | 국내 상세 카드, 모의 라벨, 피하기 근거 수 (FE-REQ-041, FE-REQ-026) |
| 예측 | 바뀌지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: SRV-REQ-040 FR-43 · SRV-REQ-024 FR-174 · BFF-REQ-040 FR-21 · FE-REQ-041 FR-25 이 파일
- **2026-10-26**: 처음 작성. `84ee294`. 리포트 `salt-server/requirements/reports/backtests/kr-judgment-backtest-2026-10-26.md`, 확인 `requirements/reports/checklists/F011-slice7b-kr-judgment-evidence.md`
