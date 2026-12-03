---
id: SRV-REQ-008
feature: F000
area: srv
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-000-scope-reset.md, pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
title: "계정 > 초대제 가입 · 세션 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

초대 코드로만 가입하는 동작과 로그인 유지 동작을 정의한다.

쓸 수 있는 초대 코드가 있어야 계정이 만들어지고, 계정 수는 설정한 상한(10명)을 넘지 않는다. 지금 이 규칙은 Kotlin `identity` 가 가진다(`SRV-REQ-048`).

---

## Feature Description

### 가입

| 검사 | 실패 코드 |
|---|---|
| 코드가 있음 | `INVITE_NOT_FOUND` |
| 아직 안 쓴 코드 | `INVITE_ALREADY_USED` |
| 만료 전 | `INVITE_EXPIRED` |
| 계정 수가 상한 미만 | `INVITE_QUOTA_EXCEEDED` |

- 같은 코드를 동시에 쓰면 하나만 성공한다. 진 쪽도 `INVITE_ALREADY_USED` 를 받는다.
- 코드 없이 계정을 만드는 길은 없다.
- 계정 상한은 설정값이다.
- 실패한 코드 시도는 기록한다. 계정을 잠그지는 않는다.

---

### 세션

| 항목 | 동작 |
|---|---|
| 있는 동작 | 로그인, 토큰 갱신 |
| 없는 동작 | 일반 회원가입 |
| 토큰 | 만료와 재발급이 있다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7 · 10~12 이 파일 · FR-30~33 · 80~82 · 85 SRV-REQ-008-02 · FR-83 · 84 · 86 · 87 SRV-REQ-008-03(보유 판정은 08-02 에도) · FR-40~44 · 90~95 SRV-REQ-008-04 · FR-50~52 · 60~63 SRV-REQ-008-05 · FR-100~104 SRV-REQ-008-06 · FR-20~25 SRV-REQ-008-07 · FR-70~72 SRV-REQ-008-08 · FR-13 · 14 는 은퇴
- **2026-12-02**: 내부 시세 반영이 틀린 행을 건너뜀(`SRV-REQ-067`)
- **2026-11-09 ~ 11-20**: 검색 묶음 경로, 기사 본문, 원인 · 해설 표 추가와 등락 기준 정정(`SRV-REQ-053` · `SRV-REQ-054` · `SRV-REQ-055` · `SRV-REQ-061` · `BFF-REQ-052` · `BFF-REQ-053` · `FE-REQ-063` · `FE-REQ-064` · `FE-REQ-068` · `FE-REQ-075` · `DB-REQ-017` · `DB-REQ-041`~`044`)
- **2026-11-10**: 국내 소유자 판정 삭제(`ADR-011`, `F018-public-market-guest-slice`)
- **2026-11-06**: 알림 규칙은 Kotlin 으로, 옛 3단계 온보딩 은퇴(`MONEY-S3a-identity-shell-slice`, `MONEY-S2c-notification-slice`, `SRV-REQ-048`, `BFF-REQ-046`, `FE-REQ-055`, `FEATURE-015`)
- **2026-10-26 ~ 11-03**: 국내 주식 확장(`SRV-REQ-040`), 저축 모델 삭제, 설명 LLM 조립(`SRV-REQ-050`)
- **2026-10-30**: 검색 · 추적 상한(`F000-asset-search-slice`), 주봉, 옛 AI 분석 표 삭제(`DB-REQ-001`)
- **2026-10-28**: 알림 1종 · 코드만 · 금액 없음 완료(`F000-notification-kind-gate`)
- **2026-09-21**: `ADR-002` 반영. 추적 자산, 뉴스, 목표 수량 추가(`FEATURE-000`)
- **2026-09-18**: 초대 · 인증 · 관심 · 뉴스 · 차트 · 보유 요약 구현(`SRV-REQ-006` · `007`)
- **2026-09-09**: 처음 씀(`SRV-REQ-009` · `010`, `DB-REQ-001`~`004`, `FE-REQ-010` · `011`)
- 참조: `FE-REQ-011`, `FEATURE-006`, `SRV-REQ-028`, `DB-REQ-004`, `BFF-REQ-008`, `DB-REQ-002`, `SRV-REQ-007`, `DB-REQ-022`, `SRV-REQ-010`, `F010-coin-judgment-inputs-slice`, `DB-REQ-044`, `DB-REQ-043`, `DB-REQ-042`, `F016-B-kr-news-flows-slice`, `F016-A-market-status-tags-slice`, `F008-explain-llm-routing-slice`, `F008-explain-citations-slice`, `FE-REQ-053`, `F011-kr-market-summary-slice`, `F004-chart-week-tab-slice`, `DB-REQ-003`
