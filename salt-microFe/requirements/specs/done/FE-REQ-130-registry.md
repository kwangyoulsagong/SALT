---
id: FE-REQ-130
split_from: FE-REQ-009
area: fe
kind: ARCH
title: "공통 > 프론트 구조 > 슬라이스 목록 구조 정의"
priority: critical
labels: [구조 정의, 공통, architecture, fsd, refactoring, layer-check, migration]
created: 2026-09-09
revised: 2026-12-03
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
reference: https://feature-sliced.design/kr/docs/guides/tech/with-nextjs
---

## Summary

슬라이스 이름 목록을 정의한다.

같은 도메인은 웹과 서버에서 같은 이름을 쓴다. 새 슬라이스는 목록에 먼저 올린 뒤 폴더를 만든다.

---

## Requirements

### 도메인 이름

| 슬라이스 | 책임 | 서버 컨텍스트 | 웹 위치 |
|---|---|---|---|
| `auth` | 초대 코드 확인, 세션, 토큰 갱신 | `auth` | 셸 |
| `home` | 홈 요약 카드 조회와 표시 | BFF 조립 | 셸 |
| `portfolio` | 보유, 평가금액 | `portfolio` | `domain-invest` |
| `market` | 시세, 실시간 구독, 차트, 관심 종목 | `market` | `domain-invest` |
| `coach` | 추천, 근거, 대화, 성적표 | `coach` | `domain-invest` |
| `plan` | 밴드 적립, 실행 기록 | `plan` | `domain-invest` |
| `indicator` | 지표 값, 빗나간 기록 | `indicator` | `domain-invest` |
| `fx` | 환율, 김프 | `fx` | `domain-invest` |
| `news` | 뉴스 목록 | `news` | `domain-invest` |
| `goal` | 목표 저축 | `goal` | `domain-savings` |
| `household` | 지출, 예산, 착지 구간 | `household` | `domain-household` |
| `tip` | 금융 팁 글 | `content` | `domain-tips` |
| `notification` | 알림 목록과 설정 | `notification` | 셸 |

- 서버 컨텍스트 이름에는 하이픈을 쓰지 않는다.
- 표에 있어도 필요한 기능이 생기기 전에는 폴더를 만들지 않는다.

---

### 목록의 위치

| 항목 | 요구 |
|---|---|
| 실행 목록 | `packages/eslint-plugin-fsd` 의 규칙 표 한 곳 (`entities`, `features`, `widgets`, `pages`, `mobile`) |
| 설명 표 | `.claude/rules/layered-architecture.md` 4절 |
| 새 슬라이스 | 두 곳에 올린 뒤 만든다. 목록에 없는 슬라이스는 쓰기 시점에 막힌다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FE-REQ-009-frontend-fsd-layer-structure 에서 나눔
