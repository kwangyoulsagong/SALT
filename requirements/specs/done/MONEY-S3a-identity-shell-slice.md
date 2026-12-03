---
id: SLICE-MONEY-S3A-IDENTITY-SHELL
title: "루트 > 계정 > 도메인 선택 온보딩과 홈 배치 슬라이스"
priority: high
labels: [슬라이스, 계정]
created: 2026-11-06
revised: 2026-12-03
status: done
---

## Summary

도메인 선택 온보딩과 홈 카드 순서, 숨김의 슬라이스를 정의한다.

모으기, 쓰는 돈, 투자 중 고른 것만 묻고 고른 것만 홈에 보인다. 순서와 숨김은 `/settings` 에서 바꾼다.

---

## 범위

### 온보딩

| 항목 | 내용 |
|---|---|
| 흐름 | 도메인 고르기, 고른 도메인 첫 입력 하나, 끝 |
| 끝 | 첫 기록 버튼이나 `나중에 하기` 를 누를 때 기록하고 그 화면으로 이동 |
| BFF | `GET /api/app/onboarding`, `PUT /api/app/onboarding/domains`, `POST /api/app/onboarding/finish`. 인증 필요 |
| 투자 미선택 | 투자 질문 0 |

### 홈 배치

| 항목 | 내용 |
|---|---|
| 저장 전 기본 | 고를 수 있었는데 안 고른 도메인은 숨김. 아직 안 고른 기존 사용자는 숨김 없음 |
| 편집 | `/settings` 패널. 홈은 읽기 전용 |
| BFF | `PUT /api/app/home/layout` |
| 연속 저장 | 차례로 보내고 마지막 서버 값을 쓴다. 저장 중 누름을 버리지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: `SRV-REQ-048` FR-1~9, `DB-REQ-040` FR-1~6, `BFF-REQ-046` FR-4~7, `FE-REQ-055` FR-2 · 4 · 5 · 7, 은퇴한 `SRV-REQ-008` FR-13 · 14 · `SRV-REQ-045` · `SRV-REQ-040` · `BFF-REQ-007` · `008`, `BFF-REQ-045` · `DB-REQ-036` · `SRV-REQ-043` · `FE-REQ-009` · `010` · `044` · `047` FR-13 · `OPS-002`, `RN-REQ-035`, `SRV-REQ-047`, F015 범위는 이 파일. 관련 `FE-REQ-010`, `FE-REQ-047`
- **2026-11-06**: 온보딩과 홈 배치 완료, 옛 3단계 은퇴. 만료 세션에서 온보딩이 멈추던 결함 수정
  - 연관 커밋: `fc0207cb` `7f2ba1ed` `066ba971` `c1baa77a` `698da12b`
