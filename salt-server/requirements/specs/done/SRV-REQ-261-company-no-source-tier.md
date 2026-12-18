---
id: SRV-REQ-261
feature: F017
area: server
kind: FEATURE
title: "코치 > 한 장 패널 > 회사 사정 > 원천 없음 단 기능 정의"
priority: high
labels: [기능 정의, 코치, 한 장 패널, 회사 사정]
created: 2026-12-18
---

## Summary

한 장 패널 회사 사정 칸이 365일 안 사실이 없을 때 "추출 결함"과 "원천 없음"을 가르는 동작을 정의한다.

쓸 수 있는 원천(켜진 매체 제목 · DART 공시)이 창 안에 있는데 사실이 없으면 `defect` · `degraded`, 원천이 하나도 없으면 `none` · `empty` 로 응답하고, 칸 채움 실측(`panel_cell_check`)은 `none` 을 결함으로 세지 않는다.

---

## Feature Description

### 회사 사정 단

| 365일 안 사실 | 쓸 수 있는 원천(365일) | `company.tier` | `company.status` |
|---|---|---|---|
| 7일 안 | 묻지 않는다 | `now` | `ok` |
| 90일 안 | 묻지 않는다 | `usual` | `fallback` |
| 365일 안 | 묻지 않는다 | `longer` | `fallback` |
| 없음 | 있음 | `defect` | `degraded` |
| 없음 | 없음 | `none` | `empty` |
| 없음 | 읽기 실패 | `defect` | `degraded` |
| 사실 읽기 실패 | — | `defect` · `brief: null` | `degraded` |

- 쓸 수 있는 원천 = 종목이 붙은 AI 경로 제목 중 켜진 매체(`news_outlet.enabled`) 또는 DART 원문 행(게시 365일 안 · 포털 행 제외 · 원문 주소를 못 찾은 `unmatched` 행 제외 — 잇기 실패는 본문 덮임이 센다) ∪ 국내 종목의 DART 공시 목록(접수 365일 안).
- 원천은 사실이 없을 때만 묻는다 — 사실이 있는 종목은 쿼리가 늘지 않는다. 물을 때는 종목 수와 무관하게 쿼리 둘(제목 한 문장 · 공시 목록 한 문장, 코인만이면 하나).
- `none` 도 빈 칸들(`headline: null` · `factCount: 0` · 업계 줄은 그대로)을 싣는다.
- 칸 표(`cells`)의 company 줄도 같은 단 · 상태. `none` · `empty` 는 company 줄에만 나온다.

### 칸 채움 실측

| 단 | 결함 수(`defects`) |
|---|---|
| `defect` | 센다 |
| `none` | 세지 않는다 — 행은 `tier = 'none'` 으로 남긴다 |

- 운영 점검 `ops/panel-cells.sql` 회사 사정 줄: `지금 n · 평소 n · 대체 n · 소식 없음 n · 결함 n`, ✗ 는 결함 > 0 일 때만. 수집 모니터 D2 는 `tier = 'defect'` 만 센다(그대로).

### 결정

- 사용자 2026-12-18 — 원천이 없는 종목은 "소식 없음"으로 분류하고, 새 원천(매체)은 따로 찾는다. 약관 판정(켜진 매체)은 바꾸지 않는다.

---

## Changelog

- **2026-12-18**: `unmatched` 행은 원천에서 뺌 — ETC · ZEC 가 맥 꺼진 사이 RSS 창 밖으로 밀린 토큰포스트 제목 하나로 결함이었다(OPS-008)

- **2026-12-18**: 새로 씀 · 구현 · done
  - 사유: 코인 42종목이 365일 동안 켜진 매체 기사 0건이라 회사 사정이 늘 결함으로 세어졌다(12-17 16:46 실측 결함 42) — 길은 멀쩡하고 쓸 재료가 없는 것을 결함과 섞었다
- 구현: `salt-server/src/coach/domain/policy/companyBrief.ts` · `salt-server/src/coach/domain/policy/coachPanel.ts` · `salt-server/src/coach/domain/ports.ts` · `salt-server/src/coach/application/GetCoachPanel.ts` · `salt-server/src/coach/application/api/index.ts` · `salt-server/src/coach/infrastructure/CompanySourceAdapter.ts` · `salt-server/src/coach/presentation/coachReport.routes.ts` · `salt-server/src/news/domain/ports.ts` · `salt-server/src/news/application/api/index.ts` · `salt-server/src/news/infrastructure/PrismaAiBodyStore.ts` · `salt-server/src/news/infrastructure/PrismaDartFilingStore.ts` · `salt-server/src/composition.ts` · `salt-server/src/coach/domain/__tests__/companyBrief.test.ts` · `salt-server/src/coach/domain/__tests__/coachPanel.test.ts` · `salt-server/src/coach/application/__tests__/getCoachPanel.test.ts` · `salt-server/src/coach/application/__tests__/measurePanelCells.test.ts` · `salt-server/src/news/application/__tests__/news.test.ts` · `ops/panel-cells.sql` · `ops/panel-cells.test.sh`
  - 짝: `BFF-REQ-154` · `FE-REQ-433` · 루트 `requirements/specs/done/F017-company-no-source-slice.md`
  - 검증: `salt-server/requirements/reports/checklists/SRV-REQ-261.md`
