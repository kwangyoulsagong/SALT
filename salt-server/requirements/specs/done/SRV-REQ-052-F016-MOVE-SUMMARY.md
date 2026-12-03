---
id: SRV-REQ-052
feature: F016
area: server
kind: FUNC
title: "코치 > 오늘 등락 한 줄 요약 기능 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-11-06
revised: 2026-12-03
status: done
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved.md
---

## Summary

오늘 등락 한 줄 요약(`FEATURE-016` ③)의 서버 동작을 정의한다. 서비스는 coach(Express — S6 전)이고 해설 인프라(`SRV-REQ-050` 라우팅 · `FEATURE-008` FR-42~44 숫자 검사 · `languageGuard` · 출처)를 재사용한다. 결정은 `ADR-009` 다.

판단 해설(explain)과 다른 유스케이스다. 판단이 아니라 지난 하루의 사실을 묶는다. 근거 인용만 쓰고 인과 단정은 0 이며, 설명 3종 게이트를 지나고 스냅샷으로 남는다.

## Data Definition

### 요약 만들기 (FR-1)

| 항목 | 동작 |
|---|---|
| 유스케이스 | `SummarizeDailyMove` — 입력은 market 의 분해(`SplitDailyMove`)와 사실 목록(`ListMoveFacts`). 공개 API 로만 받는다(`server-architecture.md` §4). 보유 · 평단 · 금액 0 |
| 배치 | `GenerateMoveSummaries` — 카드 재료는 market 공개 API `whyMovedCard`(화면 경로와 같은 유스케이스) |
| 읽기 | `GetMoveSummary` · `GET /api/ai-coach/move-summary`(시장 경로와 같은 읽는 사람 — 게스트 포함) |

### 조용한 날 (FR-2)

| 항목 | 동작 |
|---|---|
| 조건 | 사실 0 이거나 고유 몫 < 1%p · < 등락의 30%(`moveQuietReason`, 벤치마크는 등락 전체) |
| 결과 | LLM 을 부르지 않고 서버 문장 "종목만의 뚜렷한 소식은 찾지 못했어요" |
| 저장 | 하지 않는다. 요청 때 같은 규칙으로 만든다 |

### 프롬프트와 응답 검사 (FR-3)

| 항목 | 동작 |
|---|---|
| 프롬프트 | `moveSummaryPrompt.ts` — 사실 id 목록 · 번호 사실 · 몫은 말로만("무엇이 가장 컸나") · 한 문장 · 인용 표기 `[n]` 필수 · 인과 단정 · 앞날 · 매매 지시 금지 |
| 인용 | 인용 id ⊂ 입력. 인용 없는 문장(절)은 버린다 |
| 숫자 | 인용한 사실 글에 있는 것만 쓴다. 분해 숫자를 넣으면 버린다. LLM 숫자는 주입값과 대조해 다르면 버린다 |
| 말투 | `verifyMoveSummary` — 원인 단정(해설보다 엄함 — 근거 숫자가 있어도) · 앞날 · 공용 말투 검사. `languageGuard` 인과어 목록(때문 · 원인 · 덕분 · 탓 · 영향으로 …) |
| 길이 | 120자 |

### 설명 3종 게이트 (FR-4)

- `selectMoveSummary` — 분해 · 인용 ≥1 · AI 생성 표시 문구(`label: ai`).
- 실패 사유 코드: `no_split` · `no_card` · `no_citation` · `guard_blocked` · `disabled` · `pending` · `quiet`.

### 스냅샷 (FR-5)

| 항목 | 동작 |
|---|---|
| 표 | `move_explanation`(`DB-REQ-041` FR-8) — 종목 · 거래일 · 사실 지문 · 문장 · 인용 · 모델 · 생성 시각 |
| 지문 | 버전 · 자산 · 종목 · 거래일 · 사실 id(최신 12) |
| 같은 지문 | 다시 부르지 않는다. 실패 시도도 행으로 남아 LLM 1회다 |
| 새 사실 | 비동기로 재생성한다 |
| 기록 | 불변. 고치지 않고 새 행(품질 감사용) |
| 읽기 | 성공본의 인용이 지금 사실에 다 있으면 보인다 |

### 상한 (FR-6)

| 항목 | 값 |
|---|---|
| 24시간 LLM 상한 | 기존 상한(사용자 · 전체 · 토큰)을 공유한다 |
| 한 줄 몫 | 해설 배치가 끝 30회를 남긴다(`LLM_RESERVED_CALLS`) |
| 뒤 몫 | 한 줄 배치가 뒤에 도는 사실 추출 몫(60)을 남긴다(`reservedCallsBehind("moveSummary")`) — 한 줄은 240 에서 멈춘다 |
| 종목 · 거래일당 재생성 | 하루 8회 |
| 간격 | 보이는 성공본이 있으면 60분 |
| 회차 | 6 |
| 실행 | 비동기 작업(요청 스레드 0). 해설 배치 뒤 같은 LLM 워커에서 순서대로 |
| 로컬 CLI 상태 | 해설과 한 `LocalCliGate` |

### 끄기 (FR-7)

- `MOVE_SUMMARY=off` — 배치 0 · 읽기 `disabled` · ①② 그대로. 해설 LLM 을 끄면 같이 꺼진다.

### 로그 (FR-8)

- 개수 · 사유 코드 · 지연 · 토큰 수만 남긴다. 프롬프트 · 응답 원문 0.
- 사용량 원장 `purpose: move_summary`.
- `ops/salt.sh status` 줄(통과 · 검사 막음 · LLM 실패).

### 연결된 문서

market `SRV-REQ-051`(공개 API) · DB `DB-REQ-041`(`move_explanation`) · BFF `BFF-REQ-051` · 라우팅 `SRV-REQ-050` 재사용 · 루트 `requirements/specs/done/F016-D-move-summary-slice.md`

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 확인(수용 기준): 인용 없는 문장 · 입력에 없는 id · 주입값과 다른 숫자 → 버림(경계 표 테스트 `moveSummary.test.ts`) · 인과어 · 앞날 · 매매 지시 0(가드 테스트 + 실문장 3건) · 같은 지문 두 번 요청 → LLM 1회(`moveSummaries.test.ts`) · 끄기 설정 → ③ 0 · ①② 그대로
  - 결정: 평가 표본 충실도 문턱 이상이라는 켜기 조건은 2026-11-06 사용자 결정으로 켜기 조건이 아니다. 운영 중 충실도 리포트(`FC-REQ-027`)를 보고 나빠지면 FR-7 끄기. 대체 기준 충족 2026-11-12 — 주간 운영 리포트 `move-explain-*.md` · 끄기 `MOVE_SUMMARY=off`
  - 확인: 실측(2026-11-12 13:3x, 국내 카드 날 3종목) 로컬 Claude 3건 전부 통과 · 인용 2~4 · 읽기 24~66ms · BFF 경유 54~159ms. 리포트 `salt-forecast/reports/move-explain-2026-11-12.md`
  - 이전 값: FR-6 종목 · 거래일당 재생성 상한은 4 였다(8 로 정정 — 확인 2회차). 실측에서 해설이 300 을 다 써 한 줄이 굶어 끝 30회 예약을 더했다
- **2026-11-14**: 한 줄 배치가 뒤에 도는 사실 추출 몫(60)을 남긴다(`reservedCallsBehind("moveSummary")`, F017 v4 2c) — 한 줄은 240 에서 멈춤 · 경계 시험 더함
- **2026-11-12**: 확인 2회차 — 결함 다섯 고침: 프로그램 사실 id(`SRV-REQ-051`) · FR-5/6 정정 **보이는 성공본 60분 간격 · 하루 상한 8**(4 였다) · 로컬 CLI 상태를 해설과 한 게이트로 · FR-8 `salt.sh status` 줄 · FE AI 표시 대비
- **2026-11-12**: **done** — 단계 D. FR-1~8. 정정: 조용한 날 문장은 저장하지 않는다(요청 때 같은 규칙) · 문장에 분해 숫자를 넣지 않는다(숫자는 인용한 사실 글의 것만) · LLM 상한에 한 줄 몫 30 예약
- **2026-11-06**: 사용자 결정 — ③ 평가 문턱 없이 켬(비상업 · 본인 + 친구용). 게이트 · 가드 · AI 표시 유지
- **2026-11-06**: 신규(to-do) — `ADR-009`
