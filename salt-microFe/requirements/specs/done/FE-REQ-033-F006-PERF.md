---
id: FE-REQ-033
feature: F006
area: fe
kind: PERF
title: "투자 > 코치 대화 · 포지션 성능 정의 — 대화 스트리밍 · 격자 드래그 60fps"
priority: critical
labels: [성능 정의, 투자, fe, performance, budget, streaming, sse, movable-grid]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F006 코치 대화(`/coach/chat`) · 포지션(`/portfolio`)의 웹 성능 예산과 요구를 정의한다. 급소는 대화 스트리밍 중 리렌더 · `MovableGrid` 드래그 60fps · 포지션 화면의 로드와 갱신 비용이다.

대화 답은 서버 규칙 문장이라(LLM 0 — 루트 `F006-coach-conversation-slice.md` 판단 1) 문장 · 카드 · 끝이 한 번에 이어 써지고 스트림은 밀리초 안에 끝난다. 홈은 F015 카드 목록(`FE-REQ-055` FR-2)이고 3탭 IA 는 만들지 않는다(`FE-REQ-069`).

## Requirements

### 예산

| 지점 | 예산 | 실측 |
|---|---|---|
| 탭 전환 (같은 zone) | 200ms | soft navigation |
| 첫 문장 도착 | 1s | 질문 → 첫 문장 BFF p50 / p95 24.4 / 38.0ms |
| 대화 스크롤 (메시지 200) | 60fps | 답 받는 동안 긴 프레임 0 |
| 과거 메시지 로드 | 400ms | 커서 |
| `MovableGrid` 드래그 | 60fps | 구분선 끄는 동안 138프레임 전부 16.7ms · 긴 프레임 0 |
| 격자 배치 저장 | 디바운스 800ms | `features/arrange-panels/model/constants.ts` |
| 포지션 첫 페인트 | 400ms | Hero 먼저 |
| 평가금 흐름 기간 전환 | 300ms | 성과 경로만 |
| 거래 미리보기 반영 | 입력 멈춘 뒤 500ms | 디바운스 300 + 서버 200 · 미리보기 BFF p95 4.2ms |
| 벨 배지 갱신 | 150ms | |
| 코치 첫 페인트 | 400ms | `/coach/chat` 1440 LCP 496~524ms · CLS 0.0006 — 격자 · 대화 · 칸 둘을 다 그린 뒤라 같은 지표가 아니다. `FE-REQ-047` 틀 재설계 때 같은 방법으로 다시 잰다 |
| 클라이언트 JS | 증가분 40KB gzip 이하 | `/coach/chat` 첫 진입 265.2 kB · `/portfolio` 301.3 kB(전송) |

### 대화 스트리밍 리렌더 (FR-14 · FR-16 · FR-17)

| 항목 | 요구 |
|---|---|
| 리스트 key (FR-14) | `messageId` 를 쓴다. index 0건(`key={message.id}` — `packages/domain-invest/src/features/ask-coach/ui/CoachConversation.tsx`) |
| 다른 블록 (FR-16) | 대화 · 드래그 상태가 바뀌어도 추천 · 포지션 칸을 다시 그리지 않는다. 격자 칸 내용은 부모가 만든 고정 참조 요소다(`pages/coach-chat/ui/CoachChatGrid.tsx`) |
| 측정 (FR-17) | 대화 스크롤 프레임을 측정한다 — 답 받는 동안 긴 프레임 0(운영 빌드). `memo` 는 측정 없이 붙이지 않는다(`performance-frontend.md` §0) |

### `MovableGrid` 드래그 (FR-20 ~ FR-27)

| 항목 | 요구 |
|---|---|
| 구분선 (FR-20 · FR-23) | 구분선은 `left/top` 그대로다(`@repo/ui` `MovableGrid.tsx`). 위 실측이 60fps 라 transform 으로 바꿀 이유가 없다 |
| 좌표 (FR-21) | 좌표 계산은 순수 함수 `layoutTree` 이고 `ResizeObserver` 로 컨테이너 크기를 한 번만 관측한다 |
| 패널 내용 (FR-22) | 드래그 중 패널 내용을 리렌더하지 않는다 — 패널은 껍데기만 움직인다 |
| 저장 (FR-24) | 배치 저장은 800ms 디바운스(1초에서 정정). 매 프레임 저장 0건 · 떠날 때 남은 저장을 보낸다 |
| 마운트 (FR-25 · FR-26 · FR-41) | `next/dynamic` `ssr: false` · 별도 청크(`pages/coach-chat/ui/CoachChatBody.tsx`). 1280px 미만에서는 마운트하지 않아 받지 않는다 |
| 측정 (FR-27) | 드래그 프레임을 측정한다 |

### 포지션 · 거래 시트 · 벨 (FR-71 ~ FR-76)

| 항목 | 요구 |
|---|---|
| 차트 (FR-71) | 평가금 흐름 · 레이더는 `@repo/ui` SVG(`RadarChart`) 직접 렌더. 새 차트 라이브러리 0건(기본안 — 감사 문서 B13) |
| 섹션 경계 (FR-72) | 섹션별 `status` 가 독립 렌더된다(`FE-REQ-031` FR-90). Hero 를 먼저 흘리고 차트 · 레이더는 섹션 경계다(경계 ≤ 3) |
| 기간 전환 (FR-73) | 이전 계열을 유지하고 새 계열로 교체한다. 빈 차트 깜빡임 0건(`keepPreviousData` — `entities/portfolio/api/usePositionQueries.ts`) |
| 거래 시트 (FR-74) | 열 때 로드한다. 포지션 초기 번들에 넣지 않는다 — 한 번 연 뒤 붙여 둔다(`widgets/position-overview/ui/PositionOverview.tsx`, `useLazyComponent`: 청크 실패면 화면 그대로 · 한 줄 · 다시 누르면 다시 받음). 로그인 `/portfolio` 첫 진입 JS 309.9 → 301.3 kB, 시트 17.7 kB 는 누를 때 받는다(기본안 — 감사 문서 B14) |
| 미리보기 (FR-75) | 입력 300ms 멈춤 뒤 요청하고 앞 요청을 끊는다(`features/record-transaction/ui/TransactionSheet.tsx`). 입력 1회당 요청 ≤ 1 |
| 벨 배지 (FR-76) | 조회는 탭 전환 · 알림 화면 이탈 때만이다. 폴링 · 타이머 0건(D5, 루트 `F006-alerts-screen-slice.md`, `FE-REQ-031` FR-72) |

### SSE 연결 (FR-30 ~ FR-34)

| 항목 | 요구 |
|---|---|
| 연결 (FR-30 · FR-31 · FR-32) | 답마다 `EventSource` 하나 — 중복 구독 0건 · 언마운트 시 close(유령 연결 0건) · 재연결 3회 뒤 다시 받기. 무한 재시도 0건(`features/ask-coach/api/useAskCoach.ts`) |
| 측정 (FR-33 · FR-34) | 첫 문장 지연 p95 38.0ms(예산 1s). 델타가 한 번에 와 반영 지연도 같은 값이다 |

### 번들 · 접근성 · 관측 (FR-43 · FR-50 · FR-51 · FR-53 · FR-62)

| 항목 | 요구 |
|---|---|
| 의존성 (FR-43) | 신규 의존성 증가분을 PR 에 적는다 — 새 의존성 0 |
| 스트리밍 낭독 (FR-50 · FR-51) | `role="log"` + `aria-live="polite"` + 받는 동안 `aria-busy`. 스크린리더 실측은 남아 있다 |
| 드래그 알림 (FR-53) | 격자에 live 영역 0 — 칸 옮기기는 키보드 메뉴다(`features/arrange-panels`) |
| 수치 기록 (FR-62) | 성능 수정 커밋에 before/after 수치를 남긴다(슬라이스 실측 표) |

### 하지 않는 것

- 홈 3블록(총자산 · 적립 · AI 추천) 경계 · 토큰 단위 델타 버퍼링 · `memo` · 대화 가상화 · 시장 세그먼트 WS 해제 · RUM 은 이 REQ 의 요구가 아니다(대체 · 범위 이동 — Changelog).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. Acceptance Criteria · 열린 질문 · FR 대조표를 Changelog 로 옮겼다
  - 배경: 선행 `FE-REQ-030`~`032` · `BFF-REQ-030`(BFF 성능), 규칙 `performance-frontend.md` · `streaming-ssr.md`. 급소 셋 ① 홈 첫 블록 300ms ② 대화 스트리밍 중 리렌더 ③ `MovableGrid` 드래그 60fps
  - 대체된 FR(2026-11-19 정리, 루트 `WEB-perf-req-close-slice.md`, 브랜치 `feat/web-perf-close`): FR-1~7 홈 첫 블록 300ms · 3블록 · 경계 5개(홈 = F015 카드 목록 하나 · 경계 하나 — `apps/web/src/widgets/home-briefing/ui/HomeBriefing.tsx`, `FE-REQ-055` FR-2) · FR-10 · FR-12 델타 마지막 말풍선 · `memo`(델타가 문장 2~6개이고 한 번에 온다, memo 는 넣었다가 뺐다) · FR-11 · FR-15 프레임 버퍼링 · 자동 스크롤(맨 아래 80px 안을 보던 사람만 — `FE-REQ-031` FR-21) · FR-13 가상화(페이지 + 위로 더 읽기 — `FE-REQ-031` FR-20) · FR-40 홈 JS 40KB(대신 기록 — `/coach/chat` 265.2 kB · `/portfolio` 301.3 kB) · FR-42 `"use client"` 잎 한정(대화 · 격자 · 포지션은 클라이언트 조회 — 쿠키 서버 조회 목록은 `FE-REQ-013` FR-81) · FR-52 홈 블록 `aria-busy`(카드 블록 경계 하나) · FR-61 홈 → 탭 이동률(F015 사용 계측 `FE-REQ-055` FR-9 `countUsage`) · FR-70 시장 WS 해제(세그먼트 없음, 시장은 `/investments` 그대로)
  - 범위 이동: FR-60 관측 카운터 · RUM(홈 첫 블록 · 첫 토큰 · 격자 프레임 · `unavailable` 발생률 등 8종) — 배포가 없어 보낼 곳이 없다 → `OPS-001` 착수 시 · 예산 코치 첫 페인트 400ms → `FE-REQ-047`
  - 전제가 바뀐 넷: ① 대화 답은 서버 규칙 문장(LLM 0) ② 홈 3블록은 F015 홈 요약 카드(서버 `/api/home` · `homebriefing` 없음) ③ 알림은 Kotlin `notification` 서비스(`SRV-REQ-048` FR-5, 옛 표 삭제 `20261106120000_drop_legacy_notification`) ④ 3탭 IA 안 만듦(`FE-REQ-069`). LLM 경로는 `SRV-REQ-028` LLM FR(A/B 먼저)이 주인
  - 열린 질문(옛): 대화 가상화(페이지 크기 30 으로 충분한지 200개 기준 측정) · 블록별 호출 5회 서버 부하(`BFF-REQ-030`) · `role="log"` + `aria-live` 스크린리더 실측 · 1년 계열(최대 365점 × 1선)은 SVG 로 충분, `market-board` 차트 청크 재사용 확인
  - 확인(2026-11-19): 판정 done. FR-14 · 16 · 21 · 22 · 24 · 25 · 26 · 41 · 71 · 72 · 73 · 74 · 75 · 76 · 30~32 · 43 · 50 · 51 · 53 · 62 충족, FR-17 · 27 · 20 · 23 · 33 · 34 측정 충족
  - 옛 FR 원문 키워드(대체 전): FR-7 집계 1콜 되돌리기(`FE-REQ-008` FR-31) · FR-11 `requestAnimationFrame` 버퍼 · FR-14 리스트 `key` · FR-20 드래그 중 `transform` 만 · FR-25 `ssr:false`(코드 `next/dynamic`) · 정리 문서 `requirements/specs/done/WEB-perf-req-close-slice.md`
  - 옛 표기: 홈 첫 블록 p95 < 300ms · 홈 전체 1.5s · 코치 탭 첫 페인트 400ms · 델타 반영 60fps · 자산 탭 세그먼트 전환 200ms · `시장` 세그먼트 · `RadarChart`
- **2026-11-19**: FR-74 보강 — 시트를 `useLazyComponent` 로(청크 실패면 화면 그대로 · 한 줄 · 다시 누르면 다시 받음). 첫 판 `next/dynamic` 은 실패가 섹션 경계까지 올라가 페이지가 통째로 오류였다(2회차 확인)
- **2026-11-19**: **정리 · done** — FR 대조(루트 `WEB-perf-req-close-slice.md`). 거래 시트 지연 로딩(FR-74) · 실측(첫 문장 p95 38ms · 격자 138프레임 · JS 301.3 kB). 홈 FR 은 F015 대체, memo · rAF 는 문장 델타라 대체, FR-20 · 24 정정. 관측(FR-60)은 `OPS-001`, 코치 첫 페인트 예산은 `FE-REQ-047` 로 범위 이동
- **2026-09-21**: ADR-002 머리 배너. 개정: 홈 최악 블록(청구서 → AI 추천) · FR-2 · FR-5(경계 = 3블록 + 기존 2, D6) · 세그먼트 전환 예산(경로, D7). 추가: 예산 4행 · FR-70~76(시장 WS 해제 D7, 차트 · `RadarChart` 번들 B13, 거래 시트 지연 로드 · 미리보기 B14, 벨 D5). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
