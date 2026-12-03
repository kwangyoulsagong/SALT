---
id: FE-REQ-068
feature: F016
area: frontend
kind: UI
title: "뉴스 상세 모달 > 기사 본문 UI 정의 — 불러오는 동안 스켈레톤 · 못 찾으면 예전 그대로"
priority: medium
labels: [UI 정의, 뉴스]
created: 2026-11-09
revised: 2026-12-03
source: 사용자 2026-11-09 "상세 모달에 뉴스 기사 렌더링 해야지" · "국내도 똑같에"
---

## Summary

뉴스 상세 모달(`FE-REQ-065`)의 기사 본문 영역 UI를 정의한다.

모달을 열면 그 기사의 본문을 불러와 문단으로 보여 주고, 아래에 출처와 `원문 보기` 버튼을 둔다. 본문을 찾지 못하면 예전처럼 요약과 원문 링크만 보여 준다.

---

## Layout Explanation

### 본문 영역

#### Layout

| Property | Value |
|---|---|
| Direction | Vertical |
| Gap | `space.md` (문단 사이 12px) |
| 위치 | 모달 본문에서 "같은 종류 과거 반응" 영역 아래 |
| 구성 | 문단 → 출처 줄 |

#### 문단

| Property | Value |
|---|---|
| Typography | `fontSizes.base`(14) / 24 |
| Color | `text.primary` |

#### 출처 줄

| Property | Value |
|---|---|
| Direction | Horizontal, 양 끝 정렬, 좁으면 줄바꿈 |
| Gap | `space.md` |
| 좌측 | `출처 {제공처}` |
| 우측 | `원문 보기` 버튼 |

#### 출처

| Property | Value |
|---|---|
| Text | `출처 {제공처}` |
| Typography | `t7` / 20 |
| Color | `desk.text2` |

#### 원문 보기 버튼

| Property | Value |
|---|---|
| Text | `원문 보기` |
| 누르면 | 원문을 새 탭으로 연다 |
| Height | 최소 36px |
| Padding | 0 `space.md` |
| Border Radius | 8px |
| Background | `desk.line` |
| Typography | `fontSizes.base` SemiBold |
| Color | `text.primary` |

#### 불러오는 중 표시 (FR-2)

| Property | Value |
|---|---|
| Component | `Skeleton` 5줄, 줄 높이 16px |
| 표시 | 본문을 불러오는 동안 |

#### 본문을 못 찾았거나 실패했을 때 (FR-3)

| 대상 | 표시 |
|---|---|
| 코인 | 요약 + `원문 보기` 버튼 |
| 국내 | `이 소식은 본문을 찾지 못했어요. 본문은 제공처에서 볼 수 있어요.` |

---

### 국내 뉴스 목록 안내 문구 (FR-4)

| Property | Value |
|---|---|
| Text | `누르면 찾은 기사 본문을 함께 보여 줘요` |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 스타일 값은 `News.css.ts` 기준으로 적었다
- **2026-11-12**: 모달에 "같은 종류 과거 반응" 영역을 본문 **위**에 추가(F017 단계 6, 측정 태그 · `SRV-REQ-053` FR-6). 본문 찾기 · 원문 링크는 그대로
  - 사유: 본문이 길면 그 아래 영역은 보이지 않는다(실화면 확인)
- **2026-11-10**: 로그인 없이 시세 보기(F018, `ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)로 본문 조회의 로그인 조건을 없앴다. FR 은 그대로
  - 영향: `bff/src/services/app-article-body.service.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판단은 서버 — 이제 회원 · 게스트 모두)
  - 영향: `salt-microFe/packages/domain-invest/src/entities/market/api/useArticleBody.ts` — 로그인 조건 제거(게스트 토큰으로 조회)
- **2026-11-10**: 코인 프리뷰가 모달을 직접 그리지 않게 바꿨다. 본문 영역은 그대로 `NewsModal`이 받고, 모달을 띄우는 자리만 시세 보드 `NewsModalHost`로 옮겼다(`FE-REQ-065` `87eb8083`)
- **2026-11-09**: 2차 확인 — 로그인일 때만 요청(비로그인 401 요청 0), 스켈레톤은 실제 요청 중일 때만, 코인 미리보기 주석 정정
- **2026-11-09**: 신규 · done. 열린 기사 하나만 요청한다(`useArticleBody` — 본문은 바뀌지 않으므로 staleTime 무한)
  - 구현: 조회 대상은 `NewsArticleView.bodyRef`(FR-1) — 코인 `{ kind: "coin", id }` · 국내 시황 `{ kind: "kr", code, serial }` · 공시 `null`
  - 구현: 문단은 `<p>` 로만 그린다(HTML 해석 0) · 줄바꿈 `word-break: keep-all` · `overflow-wrap: anywhere` · 스켈레톤은 `aria-busy` + `aria-label` `본문을 불러오고 있어요`, 실제 요청 중일 때만(꺼진 쿼리도 v5 `isPending` 은 참이라 `isLoading` 으로 판단) · 원문 버튼 접근성 이름 `{제공처} 원문 보기(새 탭)`
  - 확인: 실화면 국내 상세(005930 · 005490) 8건 중 7건 본문 표시, 자동 시황 1건은 안내 문구, 코인 프리뷰 본문 표시, axe 0 · 가로 넘침 0 · 스크립트 실행 0
  - 확인: 로딩(2.5s 지연) 시 스켈레톤 → 본문, 실패(unavailable · 500) 시 안내 문구
- **2026-11-09**: 국내 뉴스 목록 안내 문구 변경(FR-4)
  - 이전: `제목만 모아요 · 원문은 제공처에서`
