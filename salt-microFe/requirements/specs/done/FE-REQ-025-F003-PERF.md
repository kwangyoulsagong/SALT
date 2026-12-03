---
id: FE-REQ-025
feature: F003
area: fe
kind: PERF
title: "투자 > 밸류에이션 밴드 적립 성능 정의"
priority: high
labels: [성능 정의, 투자, fe, performance, streaming-ssr, plan]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F003 밸류에이션 밴드 적립(`/plan`)의 웹 성능 예산과 경계를 정의한다. 적립 숫자는 가장 먼저 보여야 하는 값이라 김프 · 성적 · 밴드 표가 이 숫자를 기다리게 만들지 않는다.

`/plan` 은 클라이언트 잎 한 블록이고(`FE-REQ-022`), 김프 · 성적 · 실패 사례는 `weekly` 한 응답으로 온다. 홈에는 투자 카드 `note` 한 줄만 있다(`F003-v2-s3-plan-screen-slice.md` 판단 5).

## Requirements

### 예산

| 지표 | 대상 | 목표 | 상한 | 실측 |
|---|---|---|---|---|
| 적립 상세 LCP | 상세 | 1.5s | 2.5s | 404~660ms |
| CLS | 상세 | 0 | 0.1 | 0.0006 |
| 라우트 JS (gzip) | 적립 상세 | 45KB | 70KB | 라우트 전용 11.5 kB · 첫 진입 241 kB |
| 이번 달 적립 합계 도착 (B20) | `/plan` 안 블록 | 600ms | 다른 블록 차단 안 함 | BFF monthly p95 1.3ms |
| 설정 저장 응답 (D9 · B12) | 설정 | 300ms | 600ms | PATCH p95 3.8ms |
| INP (체크 버튼) | 전역 | 100ms | 200ms | 체크는 낙관적 갱신 한 번(`useCompleteWeeklyPlan.ts` onMutate) |

### 스트리밍 경계 (FR-2 · FR-7)

| 항목 | 요구 |
|---|---|
| 홈 적립 줄 (FR-2) | BFF 가 600ms 로 잘라 카드(800ms)를 막지 않는다 — 다른 블록 지연이 적립 줄을 막지 않고, 실패하면 줄만 뺀다(`bff/src/services/app-home.service.ts:26 · 98`, allSettled) |
| 경계 높이 (FR-7) | 경계의 fallback 은 최종 레이아웃과 같은 높이다. CLS 0 — 경계 minHeight 360(`pages/plan/model/index.ts`) |

### 렌더 게이트 (FR-10 · FR-12)

| 항목 | 요구 |
|---|---|
| 판정 (FR-10 · FR-12) | 서버가 준 `renderable` 필드 읽기 한 번뿐이다. 추가 fetch 0건 · O(1)(`entities/plan/ui/PlanAssetCard.tsx:42`). 게이트 때문에 스트리밍이 지연되지 않는다 |

### 번들 (FR-22)

| 항목 | 요구 |
|---|---|
| 차트 라이브러리 (FR-22) | 적립 화면에 넣지 않는다. plan 슬라이스 import 0 — 진행 막대는 `@repo/ui` ProgressBar |

### 캐시와 재검증 (FR-30 · FR-32 · FR-33 · FR-34)

| 항목 | 요구 |
|---|---|
| 주간 계획 (FR-30) | `no-store`(사용자별 데이터). BFF plan 다섯 경로 `Cache-Control: no-store` — `bff/src/rest/controllers/plan.controller.ts:41 · 50 · 57 · 66 · 75` · 시험 `__tests__/plan.controller.test.ts:151` |
| 체크 성공 (FR-32) | plan 키만 무효화한다. 홈 전체 무효화 금지(`features/complete-weekly-plan/api/useCompleteWeeklyPlan.ts:36`) |
| 브라우저 저장 (FR-33) | `localStorage` 에 적립 금액을 캐시하지 않는다(월 적립액 입력값 포함). plan 슬라이스 · `@repo/core/plan` 에 브라우저 저장소 사용 0 · React Query 저장 persister 없음 |
| 이번 달 합계 (FR-34) | `no-store` + `planQueryKeys.all` 무효화. 합계 실패 격리는 `widgets/weekly-plan/ui/WeeklyPlanBoard.tsx:98-101` |

### 하지 않는 것

- 홈 ② 블록 · 홈 셸 flush · 김프 별도 경계 · 실패 이력 lazy fetch · RUM · CI 번들 회귀 · Lighthouse CI 는 이 REQ 의 요구가 아니다(대체 · 범위 이동 — Changelog).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. Acceptance Criteria · 부하 시나리오 · 열린 질문을 Changelog 로 옮겼다
  - 배경: 선행 `FE-REQ-008`(스트리밍 SSR) · `BFF-REQ-022`(BFF 예산), 짝 `FE-REQ-022`(UI) · `023`(FUNC) · `024`(API), 규칙 `performance-frontend.md` · `streaming-ssr.md`
  - 대체된 FR(2026-11-19 정리, `WEB-perf-req-close-slice.md`): FR-1 홈 셸 flush(홈 ② 블록이 없다, F003 몫 아님) · FR-3 적립 상세 첫 경계(한 블록 — `packages/domain-invest/src/pages/plan/ui/PlanBody.tsx:10-13` ssr:false) · FR-4 김프 별도 경계(요청 경로에 김프 upstream 호출이 없다 — `salt-server/src/plan/domain/policy/bandCard.ts:34`) · FR-5 밴드 표 정적 셸(응답과 함께 그린다, LCP 404~660ms) · FR-6 · FR-11 실패 이력 별도 fetch(한 응답에 3건 + 전체 수 — `salt-forecast/src/salt_forecast/domain/accumulation.py:34`) · FR-20 · FR-21 클라이언트 잎 결정(본문 전체가 dynamic 청크) · FR-23 설정 폼 lazy(설정이 `/plan` 본문 안, 라우트 전용 JS 11.5 kB 라 나눌 이득 없음) · FR-31 실패 이력 `revalidate: 3600`(경로 없음) · FR-35 목표 화면 합계 별도 Suspense 경계(합계가 `/plan` 안 블록 — 글로벌 플랜 판단 4) · FR-42 · FR-43 CI 번들 · Lighthouse CI(CI 를 두지 않는다 — 사용자 2026-11-04, `done-checklist.md` §1, 대신 실측)
  - 범위 이동: FR-40 · FR-41 RUM(`block=plan`, `block=kimchi`) · `plan_multiplier_blocked` 발생률 대시보드는 배포 안 함 — 보낼 곳이 없다 → `OPS-001` FR-9 착수 시
  - 옛 예산 행(대체): 홈 셸 TTFB 200ms/400ms · 홈 ② 블록 도착 700ms/1.2s · 김프 게이지 도착 1.2s · 실패 이력 lazy fetch 400ms/800ms
  - 부하 시나리오(옛): 김프 upstream 타임아웃 1.5s 후 실패 · 지표 전체 실패 `indicators: []` · 실패 이력 없음 `renderable:false` 추가 fetch 0건(실화면 확인 — `FE-REQ-022` 체크리스트) · 자산 20종 `items.length=20` LCP 2.5s(자산 2로 대체) · 느린 3G 400kbps 홈 셸 1s(F003 몫 아님)
  - 확인(2026-11-19): 실측은 임시 서버 4020(쿼리 줄 셈) · 임시 BFF 4011 · 예열 2회 뒤 10~20회 순차 · 웹은 투자 zone 운영 빌드 헤드리스 1440×900 3회. 판정 done. 남은 것 FR-40 · 41(`OPS-001` FR-9)
  - 옛 표기(대체 전): FR-20 `BandTable` · `IndicatorTrackRecord` 클라이언트 번들 제외 · FR-32 `revalidateTag` · FR-34 태그 `plan-monthly` · FR-11 `renderable: false` 일 때 실패 이력 fetch 0건
  - 열린 질문(옛): 홈 ② 블록 700ms 목표는 BFF 300ms + 서버 계산 시간에 달림 · 실패 이력 `revalidate: 3600` 공유 캐시를 BFF 에 둘지 Next 캐시에 둘지
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — v1 경계 FR 대체 · CLS 0.0006 · LCP 404~660ms · 라우트 전용 JS 11.5 kB 실측 · plan 응답 `no-store` · FR-40 · 41 은 `OPS-001` FR-9 로 범위 이동. to-do → done
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. FR-2 개정(홈 D6 구성), 이번 달 합계·설정 저장 예산과 FR-34·35 추가(B20 · D9 · B12)
