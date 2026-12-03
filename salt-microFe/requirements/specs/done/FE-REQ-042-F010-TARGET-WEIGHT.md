---
id: FE-REQ-042
feature: F010
area: fe
kind: UI
title: "투자 > 이번 주 목표 비중 카드 · 내 기준 폼 투자금 · 목표 변동성 UI 정의 (확률 없음 · 3종 고지 상시)"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-29
revised: 2026-12-03
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §4-3 6 · §9-4 · §9-5 ① · §10 슬라이스 5
---

## Summary

이번 주 목표 비중 카드와 내 기준 폼의 투자금 · 목표 변동성 칸 UI를 정의한다. 추천이 아니라 비중 안내이고, 확률은 없다.

보유 + BTC · ETH 를 변동성만으로 나눈 서버 계산을 그대로 보이고, 규칙의 근거 · 과거 성적 · 빗나간 때를 접지 않고 둔다. 본문은 코치 리포트 첫 패널(`#target-weight`)에, `/investments` 에는 요약 띠 한 칸만 둔다.

---

## Layout Explanation

### 보여 주는 원칙

| 원칙 | 내용 |
|---|---|
| 명령형 · 확신 · 목표가 | 0. 차는 숫자(원 · 수량)와 `부족` · `초과` · `맞음` 글자만. `사세요` · `줄이세요` 없음 |
| 배지 색 | 중립색 — 상승 빨강 · 하락 파랑을 매수 · 매도 신호로 쓰지 않는다 |
| 고지 | 접지 않는다 |
| `나았다` | 서버가 참이라고 할 때만. 타이밍 몫이 증명되지 않았으면 `같은 비중을 고정으로 둔 것과 차이를 증명하지 못했어요` |
| 전체 기준 | 투자금을 안 적었으면 `코인 평가금 합을 전체로 봤어요 — 현금이 있으면 실제 비중은 더 낮아요` + 투자금 적기 링크(`#risk-budget`) |
| 계산 | 프론트 0 — 표시 형식만. 비중은 소수 1자리 %(7.1% · 5.0%) |

### 코치 리포트 카드 `#target-weight` (FR-13)

#### 종목 줄 (FR-2)

| 항목 | 표시 |
|---|---|
| 구성 | 로고 · 이름 · 목표 · 지금 · 상태 배지 · 차(원 · 수량) · σ · 손절선 · 닿으면 손실 · 보유 없음 표시 |
| 빠진 종목 | 로고와 사유 |

#### 합계 (FR-3)

| 항목 | 표시 |
|---|---|
| 내용 | 코인 목표 합 · 지금 · 현금 몫 · 모두 손절선에 닿으면(+ 남은 월 손실 예산의 %) · 목표 BTC 베타 합 · 전체 금액 |

#### 무효화 조건 (FR-4)

| 조건 | 표시 |
|---|---|
| 1 | 다음 월요일 09:00 |
| 2 | σ ±25% |
| 3 | 손절선 |

#### 3종 고지 (FR-5)

| 항목 | 표시 |
|---|---|
| 규칙 | 문장(목표 σ · 기본값) |
| 기록 | 기간 · BTC · ETH · 매주 · 수수료. 기록 목표 σ 가 다르면 밝힘 |
| 성적 | 이 규칙 vs BTC 보유 CAGR · MDD · 상승 포착 · claims 3 · 놓친 상승 · 잃은 달 · `하지 않는 것` |

#### 과거 성적 자리 (FR-12)

| 상태 | 표시 |
|---|---|
| `recordSource: live` | 라이브(누적 · 낙폭 · BTC 같은 주 · 상승 포착 · 가장 크게 잃은 주) → 백테스트 |
| 그 외 | 백테스트 + `라이브 채점 중 n/30주`(첫 주 전이면 시작일) |

#### 보유 알트 (FR-10)

| 항목 | 표시 |
|---|---|
| 한 줄 | `과거 기록이 비중을 뒷받침하지 않아 목표 비중이 없어요` + [알트를 넣지 않는 근거](후보 몫별 연수익 vs BTC · ETH 만 · 모든 목표에서 나빴다 · 생존 편향) |
| 규칙 밖 보유 비중 | `줄이라는 뜻이 아니에요` |
| 상태 | 부족 · 초과 · 금액 없음 |

#### 현금 없음 (FR-11)

| 항목 | 표시 |
|---|---|
| `no_room` | 배지 `현금 없음` + 한 줄 |
| `gapCapped` | `남은 현금만큼으로 줄인 값` |

#### 재료 정지 (FR-14)

| 항목 | 표시 |
|---|---|
| `stale_inputs` | `시세나 변동성 데이터가 제때 갱신되지 않아 목표 비중을 잠시 보이지 않아요` |

### `/investments` 요약 띠 (FR-7 · FR-13)

| 항목 | 표시 |
|---|---|
| 자리 | `judgment-overview` 첫 칸(두 칸 폭) |
| 내용 | `TargetWeightSummary` — 목표 비중 · 현금 한 줄 + 3종 고지 한 줄(근거 · 과거 연수익 · 낙폭 · 가장 크게 잃은 달) |
| 실패 | 따로 부르고 따로 실패. blocked 사유 · unavailable 문구 |

### 내 기준 폼 (FR-6)

| 칸 | 동작 |
|---|---|
| 투자금(현금 포함) | 비우면 지움 |
| 목표 변동성(연) | 기본값이면 칸을 비운다 |
| 보냄 | 고치지 않은 칸은 보내지 않음 |
| 저장 · 거래 기록 뒤 | 목표 비중을 무효화 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 설계 원칙 · 상태 열 · 번호 주석을 아래로 옮겼고 표 · 줄글이 섞인 Changelog 를 한 목록으로 모았다
  - 구현: core 타입 `TargetWeightView` · `TargetWeightResult`(BFF 계약 사본) · 엔드포인트 · 쿼리 키 · `useTargetWeights`(수화 뒤 토큰, 60초, 4xx 재시도 없음, FR-1) · `@repo/core/coach` `targetWeight.ts` 계약 동기화(`no_room` · `gapCapped` · `no_record` · `outsideRuleWeight` · `fundableKrw` · `altShare` · `live` · `recordSource`, FR-9, `ccd1b15`) · FR-13 `4335b7d` · FR-14 `1efb44d`(화면 실측 전)
  - 범위 밖: FR-8 홈 `이번 주 목표 비중` 한 줄(홈은 사용자 결정). 코치 리포트 위험 게이지 합산 재배치는 FR-13 으로 완료
  - 번호: `FE-REQ-041` 은 F011(국내 주식)이 예약. 첫 커밋 메시지(`26eef7c` · `e1ef668`)에는 041 로 적혀 있고 `11e7a65` 에서 코드 주석을 고쳤다
  - 이 REQ 의 이름은 `비중 안내`(`FEATURE-010` OQ 3 결정). 리서치 §9-4 의 `[오늘의 판정]` 자리(`FE-REQ-040` FR-9)를 확률 없이 채운다. 새 화면 0
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 파일만 걸침 — `packages/domain-invest/src/entities/coach/api/useTargetWeights.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 5개(경로 이동 내용 무변경 2 · 수정 3 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): 파일만 걸침 — `widgets/judgment-overview/model/messages.ts` 에 국내 탭 이름(`krRegionLabel`). 목표 비중 칸은 국내 탭에 두지 않는다(BTC · ETH 값뿐 — `FE-REQ-050` FR-5)
- **2026-10-30**: 파일만 걸침 — `fsd-widgets.md` 위젯 표에 `asset-search` 행 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-28**: `F000-api-error-normalize`(파일만 걸침) — 재시도 판정 → `retryWhileRetriable(1)`. 동작 변화: 연결 실패(`TypeError`) · 429 는 다시 부르지 않는다
- **2026-10-07**: FR-14 — 재료 정지 막힘 문구(F010 슬라이스 7)
- **2026-09-29**: FR-9~13 — target-weight@2 알트 규칙 밖 · 라이브 · 투자 화면 요약 띠로 재배치(사용자 지적 "invest 메인에 다 있어야 하나")
- **2026-09-29**: 초판 · FR-1~7 완료(`26eef7c` · `e1ef668` · 번호 정정 `11e7a65`)
