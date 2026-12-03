---
id: FE-REQ-065
feature: F016
area: frontend
kind: UI
title: "투자 > 뉴스 행 UI 정의"
priority: medium
labels: [UI 정의, 투자]
created: 2026-11-09
revised: 2026-12-03
source: salt-microFe/requirements/reports/research/2026-11-09-news-ui-measure.md
---

## Summary

뉴스 한 건을 보여 주는 행을 정의한다.

코인 미리보기, 국내 미리보기, 국내 상세의 오늘 소식, 모달 아래 목록이 같은 행을 쓴다.

---

## Layout Explanation

### 행

| Property | Value |
|---|---|
| 구성 | 제목, 요약, 메타 줄, 측정 태그, 오른쪽 썸네일 |
| Padding | 8 × 12 |
| Gap | 20 |
| Border Radius | 10 |
| Hover Background | `rgba(7,25,76,.04)` |
| Focus | 2px 외곽선 |
| 구분선 | 없음 |
| 누르면 | 행 전체가 버튼. 모달을 연다 |
| 읽는 이름 | `{제목} — 소식 자세히 보기` |

### 글자

| 요소 | 표시 |
|---|---|
| 제목 | 14/600/20, 한 줄 |
| 요약 | 13/500/20, 두 줄. 없거나 제목을 되풀이하면 그리지 않음 |
| 메타 | `{출처} ・ {시각}`, 12/500/16, 보조색 |
| 칩 | 국내의 공시 · 시황. 출처와 같은 글이면 숨김 |

### 측정 태그

| Property | Value |
|---|---|
| 내용 | `{사건 종류}`, `보통 올랐던 소식` · `보통 내렸던 소식` · `반응 엇갈림` · `같은 종류 {n}건뿐`, `선반영 {±n%}` |
| Height | 20 |
| 색 | 방향 색 없음 |

### 썸네일

| Property | Value |
|---|---|
| Size | 72 × 60 |
| Border Radius | 6 |
| 보이는 때 | 이미지가 있을 때 |

### 놓는 곳

| 위치 | 건수 |
|---|---|
| 코인 · 국내 미리보기 | 첫 한 건 |
| 국내 상세 오늘 소식 | 받은 전부 |


## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-065 의 FR-1 · 2 가 이 파일 · FR-3~5 · 7(읽는 이름) · 8 .p02 · FR-6 · 7 .p03. FR-9 는 아래
  - FR-9: 새 BFF 경로를 만들지 않고 오늘 소식 항목에 `related`(이름 · 등락률)를 싣는다
  - 원인 · 실측: `salt-microFe/requirements/reports/research/2026-11-09-news-ui-measure.md` §1~3. 결정 대기 §7 D1 ~ D4
  - 검색 모달 뉴스에는 측정 태그가 없다
- **2026-11-19**: 글자 · 면 하드코딩을 토큰으로
- **2026-11-12**: F017 단계 6 측정 태그 칩(`SRV-REQ-053` FR-6)
- **2026-11-09**: 신규 · FR-1~7 · 9 구현(커밋 `d9726f50` · `c274feaa` · `77fbd19b`). 남은 것 FR-8
