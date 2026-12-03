---
id: FE-REQ-127
split_from: FE-REQ-008
area: fe
kind: ARCH
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
title: "공통 > 스트리밍 SSR > Suspense 경계 구조 정의"
priority: critical
labels: [구조 정의, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

화면을 Suspense 경계로 나누는 구조를 정의한다.

소스가 여럿인 화면은 블록마다 로딩과 실패를 격리한다.

---

## Requirements

### 경계

| 항목 | 기준 |
|---|---|
| 단위 | 블록마다 Suspense + error boundary |
| 부분 실패 | 한 블록 실패가 화면 전체를 죽이지 않는다 |
| 개수 | 화면당 5개 이하 |
| `loading.tsx` | 라우트 전환용. 블록 지연에 쓰지 않는다 |
| 스켈레톤 | 실제 블록과 같은 높이, 늦게 오는 블록에 `aria-busy` |
| 되돌리기 | 화면 단위로 스트리밍을 끌 수 있다 |

### 화면

| 화면 | 방식 |
|---|---|
| 셸 홈 | 카드 묶음 경계 1개. 클라이언트에서 조회하므로 스트리밍하지 않고 실패만 격리한다. 카드별 실패는 BFF 가 `degraded` 로 준다 |
| 코치 대화 | 첫 화면은 서버, 진행 중 응답은 SSE (FE-REQ-032) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20 · 21 · 24 ~ 26 (FE-REQ-008 에서 나눔)
