---
id: BFF-REQ-154
feature: F017
area: bff
kind: FEATURE
title: "코치 > 한 장 패널 뷰모델 > 회사 사정 원천 없음 기능 정의"
priority: high
labels: [기능 정의, 코치, 한 장 패널, 회사 사정]
created: 2026-12-18
---

## Summary

한 장 패널 뷰모델(`GET /api/app/ai-coach/panel`)이 서버 회사 사정 칸의 새 단 `none` 을 그대로 넘기는 동작을 정의한다.

회사 사정 칸이 `none` 이면 `company.tier: "none"` · `company.status: "empty"` 와 같은 값의 칸 표 줄을 내보내고, 다른 칸의 `none` 은 계약 밖으로 보아 결함으로 내린다.

---

## Feature Description

### 회사 사정 칸

| 서버 `company` | 뷰모델 `company.tier` · `status` | 내린 칸(`degradedBlocks`) |
|---|---|---|
| `none` + 빈 칸들 | `none` · `empty` | 아니다 |
| `defect` + 빈 칸들 | `defect` · `degraded` | 아니다 |
| `none` + 모양이 틀린 칸 | `defect` · `degraded` | `company` |
| 모르는 단 | `defect` · `degraded` | 아니다 |

### 다른 칸

| 서버 단 | 뷰모델 |
|---|---|
| 원인 · 점검 · 성적 · 해설의 `none` | `defect` · `degraded` |

- 상태 표: `now` → `ok` · `usual` · `longer` → `fallback` · `defect` → `degraded` · `none` → `empty`(서버와 같은 표).
- 프론트 계약 `@repo/core` `PanelTier` · `PanelStatus` 에 같은 값을 더했다(`FE-REQ-433`).

---

## Changelog

- **2026-12-18**: 새로 씀 · 구현 · done
  - 사유: 서버 `SRV-REQ-261` 이 회사 사정 칸에 원천 없음(`none`)을 더했다 — 뷰모델이 모르는 단을 결함으로 접으면 화면이 다시 결함 문구를 낸다
- 구현: `bff/src/services/coach-panel.viewmodel.ts` · `bff/src/services/__tests__/coach-panel.test.ts`
  - 검증: `bff/requirements/reports/checklists/BFF-REQ-154.md`
