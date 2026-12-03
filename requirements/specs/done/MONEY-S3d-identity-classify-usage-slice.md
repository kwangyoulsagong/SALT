---
id: SLICE-MONEY-S3D-IDENTITY-CLASSIFY-USAGE
title: "루트 > 계정 > 개인 데이터 등급과 사용 계측 슬라이스"
priority: high
labels: [슬라이스, 계정]
created: 2026-11-13
revised: 2026-12-03
status: done
---

## Summary

저장하는 데이터의 등급 공개와 도메인 사용 계측의 슬라이스를 정의한다.

`/settings` 의 `저장하는 것 · AI 로 가는 것` 패널에서 저장 항목과 AI 입력 필드를 본다. 도메인 방문과 홈 카드 클릭은 금액 없이 센다.

---

## 범위

### 데이터 등급

| 항목 | 내용 |
|---|---|
| 원천 | 표 주석 `<등급>: <설명>`. 등급은 `record`, `financial`, `sensitive` |
| 서비스 경로 | `GET /api/<service>/me/data-classification`. Express 는 AI 입력 필드 목록을 같이 준다 |
| BFF | `GET /api/app/me/privacy` |
| 누락 | 사람 표에 등급이 없으면 테스트가 실패한다 |
| AI 입력 | 시장 사실만. 사람 기록은 보내지 않는다. 공개 목록은 프롬프트가 쓰는 필드와 같아야 한다 |

### 사용 계측

| 항목 | 내용 |
|---|---|
| 경로 | `POST /api/app/me/usage` 가 identity 의 `POST /api/identity/me/usage {domain, kind}` 로 간다 |
| 허용 값 | 서버의 허용 목록 |
| 저장 | 사용자 해시, 날짜, 도메인, 종류당 한 행의 횟수. 시각, 금액, 화면 내용 없음 |
| 삭제, 내보내기 | 사람 행 목록에 포함 |
| 전송 실패 | 화면에 영향 없음 |
| 주간 보기 | `ops/salt.sh usage` 가 주간 활성, 재개율, 카드 클릭을 보인다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: `SRV-REQ-048` FR-6 · 7, `DB-REQ-040` FR-6 · 7, `BFF-REQ-046` FR-10 · 11, `FE-REQ-055` FR-7 · 9, `OPS-002` FR-8, `FEATURE-015` FR-5 · 6, `BFF-REQ-045` · `DB-REQ-017` · `FE-REQ-009` · `013` · `035` · `053` · `056` · `057` · `058` · `067`, `RN-REQ-035` 범위는 이 파일. 관련 `FE-REQ-013`, `FE-REQ-035`, `FE-REQ-053`, `FE-REQ-067`
- **2026-11-13**: S3c 에서 되돌려 둔 시작분을 되살려 구현하고 로컬 DB 에 적용
