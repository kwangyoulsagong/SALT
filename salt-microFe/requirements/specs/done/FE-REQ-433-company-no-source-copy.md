---
id: FE-REQ-433
feature: F017
area: frontend
kind: UI
title: "투자 > 종목 상세 > 한 장 패널 > 회사 사정 원천 없음 UI 정의"
priority: high
labels: [UI 정의, 투자, 한 장 패널, 회사 사정]
created: 2026-12-18
---

## Summary

한 장 패널 회사 사정 줄이 원천 없음(`company.tier: "none"`)일 때 보이는 문구를 정의한다.

데스크톱 종목 상세와 휴대폰 `/m/investments/[symbol]` 의 회사 사정 줄에 오류 색 없이 본문 한 줄 · 보조 한 줄을 보인다. 원천은 있는데 사실이 없을 때(`defect`)의 문구는 그대로다.

---

## Layout Explanation

### 회사 사정 줄 — 사실 없음

#### 본문

| 단 | Text | Typography · Color |
|---|---|---|
| `none` | `이 종목은 아직 쓸 수 있는 공시 · 기사 원천이 없어요` | 줄 본문(`mainText`) — 다른 줄 본문과 같다 |
| 그 밖(`defect`) | `확인된 공시 · 기사 사실이 아직 없어요` | 같다 |

#### 보조

| 단 | Text | Typography · Color |
|---|---|---|
| `none` | `약관이 허락한 매체 기사와 공시만 읽어요 — 원천이 생기면 사실을 뽑아 여기에 보여요` | 줄 보조(`sub`) |
| 그 밖(`defect`) | `약관이 허락한 매체 기사와 공시에서 뽑은 사실만 보여요` | 같다 |

#### 상태

| 대상 | 표시 |
|---|---|
| 칸 읽기 실패(`brief: null`) | `회사 사정을 지금 불러오지 못했어요`(오류 줄 — 그대로) |
| 아이콘 · 머리글 | `▤` · `회사 사정` — 단과 무관 |

---

## Changelog

- **2026-12-18**: 새로 씀 · 구현 · done
  - 사유: 서버 `SRV-REQ-261` · BFF `BFF-REQ-154` 가 원천 없음을 결함과 갈랐다 — 화면도 "아직 사실이 없어요"(뽑을 게 있는데 못 뽑음)와 "원천이 없어요"를 다르게 말한다
- 구현: `salt-microFe/packages/core/src/coach/coachPanel.ts` · `salt-microFe/packages/domain-invest/src/entities/coach/model/panelMessages.ts` · `salt-microFe/packages/domain-invest/src/entities/coach/ui/ScenarioPanel/CompanyRow.tsx`
  - 검증: `salt-microFe/requirements/reports/checklists/FE-REQ-433.md`
