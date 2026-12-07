---
id: FE-REQ-046
feature: F008
area: frontend
kind: UI
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
title: "투자 > 종목 상세 > 주요 사건 카드 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

종목 상세 주요 사건 카드의 UI를 정의한다.

앞으로 5주 안의 일정을 한 줄씩 보여 주고, 줄을 펼치면 과거 같은 일정 뒤 움직임이 평소와 나란히 나온다. 코인 상세와 국내 상세가 같은 카드를 쓴다.

---

## Layout Explanation

### 위치

| 화면 | 탭 |
|---|---|
| 코인 상세 | `일정` |
| 국내 상세 | `소식 · 일정`, 종목 뉴스 아래 |

### 머리

| Property | Value |
|---|---|
| 제목 | `주요 사건` |
| 배지 | `호재 · 악재 판정 아님` |
| 설명 (코인 상세) | `앞으로 5주 안의 미국 거시 일정이에요. 과거 같은 일정 뒤 움직인 폭을 평소와 비교해요.` |
| 설명 (국내 상세) | `앞으로 5주 안의 국내 · 미국 주요 일정이에요. 과거 같은 일정 뒤 이 종목이 움직인 폭을 평소 거래일과 비교해요.` |

- 날짜는 국내 요약 띠와 같은 모양 `12.10(목)`(`FE-REQ-364`). 여러 해에 걸친 지난 날짜(빗나간 때 · 채점 기간)만 해를 붙인 `2026-07-07`.
- 설명은 카드가 놓인 상세 화면으로 고른다. 일정 구성(지역이 섞였는지)으로 고르지 않는다.
| 카드 맨 아래 | 서버가 준 고지 문장 |

### 묶음

| Property | Value |
|---|---|
| 순서 | `이 종목 일정`, `시장 일정` |
| 묶음 제목 | 두 묶음이 다 있을 때만 |
| 묶음 안 순서 | 서버가 준 순서 |

### 일정 줄

| Property | Value |
|---|---|
| 왼쪽 | `오늘` 또는 `D-{n}` |
| 가운데 | 일정 이름 |
| 지역 표시 | `국내` `미국`. 두 지역이 섞일 때만 |
| 섞일 때 이름 | 지역 말을 뺀 이름 (`고용보고서`, `소비자물가(CPI)`) |
| 오른쪽 | 날짜, 요일, 시각 (서울) — `12.10(목) 04:00` |
| 끝 | `›`. 펼치면 방향이 바뀐다 |

### 일정 이름

| 종류 | 표시 |
|---|---|
| FOMC | `FOMC 금리 결정` |
| 미국 물가 | `미국 소비자물가(CPI)` |
| 미국 고용 | `미국 고용보고서` |
| 한국은행 | `금통위 기준금리 결정` |
| 국내 물가 | `소비자물가동향` |
| 수출입 | `수출입동향` |
| 동시만기 | `선물 · 옵션 동시만기` |
| 실적 공시 | `실적 공시` |
| 실적 발표 일정 | `실적 발표(회사 공시)` |

### 펼침

| 대상 | 표시 |
|---|---|
| 비교 | `이 일정 뒤` 와 `평소` 를 같은 축에. 열은 `하위 5%` `중앙값` `상위 5%` |
| 크기 | `평소보다 움직임 {n}배` |
| 횟수 | `오른 적 {비율} · 표본 {n}회` |
| 발표 전 | `발표 전 5일 중앙값 {값}` |
| 빗나간 때 | `{날짜} — 실제 {값} (그때 범위 {아래} ~ {위})` |

### 막힌 값

| 사유 | 표시 |
|---|---|
| 표본 부족 | `표본이 쌓이는 중` |
| 빗나간 사례 없음 | `빗나간 사례 정보가 없어 꺼 둠` |
| 통계 부족 | `통계 정보가 모자라 꺼 둠` |
| 계산 전 | `아직 계산 전` |
| 그 밖 | `지금은 보여 드릴 수 없어요` |

### 상태

| 상태 | 표시 |
|---|---|
| 불러오는 중 (국내) | 제목 자리와 줄 다섯 개 스켈레톤 |
| 일정 없음 | `앞으로 5주 안에 예정된 일정이 없어요.` |
| 실패 | `주요 사건을 지금 불러올 수 없어요.` |

---

## Changelog

- **2026-12-07**: 날짜 모양을 국내 요약 띠와 한 벌로(전: 일정 줄 `12. 10. (목) 04:00` · 실적 기간 `1.23 ~ 2.1` · 기한 `3. 31. (수)`) — 같은 화면 묶음에 두 모양이 섞여 보였다(사용자 결정). 포맷은 `@repo/web-shared/lib` `formatMonthDay` 한 곳
- 구현: `salt-microFe/packages/web-shared/src/lib/formatMonthDay.ts` · `salt-microFe/packages/web-shared/src/lib/formatMonthDay.test.ts` · `salt-microFe/packages/web-shared/src/lib/index.ts` · `salt-microFe/packages/domain-invest/src/entities/coach/ui/EventsCard.tsx` · `salt-microFe/packages/domain-invest/src/entities/coach/ui/EarningsDetail.tsx` · `salt-microFe/packages/domain-invest/src/entities/market/ui/MarketBriefingPanel/MarketBriefingPanel.tsx` · `salt-microFe/packages/domain-invest/src/entities/market/lib/index.ts`
- **2026-12-07**: 머리 설명을 놓인 화면으로 고름(전: 지역이 섞이면 국내 설명) — 국내 상세에서 일정이 비거나 · 실적 공시 줄만 있거나 · 미국 일정만 남으면 코인 설명이 나왔다(실화면). done
- 구현: `salt-microFe/packages/domain-invest/src/entities/coach/model/eventsCardHead.ts` · `salt-microFe/packages/domain-invest/src/entities/coach/model/eventsCardHead.test.ts` · `salt-microFe/packages/domain-invest/src/entities/coach/model/index.ts` · `salt-microFe/packages/domain-invest/src/entities/coach/ui/EventsCard.tsx` · `salt-microFe/packages/domain-invest/src/pages/investment-detail/ui/KrEvents.tsx` · `salt-microFe/packages/domain-invest/src/widgets/symbol-analysis/ui/SymbolAnalysis.tsx`
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 2 · 4 · 7 이 파일 / FR-1 · 6 · 8 FE-REQ-362 / FR-3 FE-REQ-363 / FR-5 FE-REQ-364
- **2026-11-19**: 상세 재설계로 판단 카드 아래에서 일정 탭으로 옮김(FE-REQ-049)
- **2026-11-17**: 실적 공시 줄 추가
- **2026-11-02**: 1단계 구현. 지역 표시를 붙일 때 이름에서 지역 말을 뺌
- **2026-10-30**: 초판
