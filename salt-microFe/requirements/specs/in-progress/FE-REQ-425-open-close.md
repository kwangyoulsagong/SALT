---
id: FE-REQ-425
split_from: FE-REQ-065
feature: F016
area: frontend
kind: UI
title: "투자 > 뉴스 상세 모달 > 열고 닫기 기능 정의"
priority: medium
labels: [기능 정의, 투자]
created: 2026-11-09
revised: 2026-12-03
source: salt-microFe/requirements/reports/research/2026-11-09-news-ui-measure.md
---

## Summary

뉴스 상세 모달을 열고 닫는 동작을 정의한다.

주소가 모달 상태라서 새로고침과 뒤로가기로도 열리고 닫힌다.

---

## Feature Description

### 주소

| 항목 | 동작 |
|---|---|
| `news` | 열린 소식 id |
| `newsOf` | 그 소식의 종목(코인 심볼 또는 국내 코드). 시세 화면에서 연 경우 |
| 열기 | 주소를 쌓는다. 스크롤 위치 유지 |
| 모달 안에서 다른 소식 | 주소를 바꾼다 |
| 닫기(직접 연 것) | 뒤로 간다 |
| 닫기(주소로 들어옴) | 주소에서 `news` · `newsOf` 만 지운다 |
| 새로고침 | 시세 화면은 `newsOf` 종목의 목록에서 다시 찾는다 |

- 예: 미리보기 종목이 다른 것으로 바뀌어도 열린 모달은 그대로다.

### 닫는 방법과 포커스

| 항목 | 동작 |
|---|---|
| 닫기 | `Esc`, 배경, 닫기 버튼, 뒤로가기 |
| 열려 있는 동안 | 포커스를 모달 안에 가두고 뒤 스크롤을 잠근다 |
| 닫은 뒤 | 연 행으로 포커스를 돌린다 |


## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-065 의 FR-6 · 7. 원안 `router.replace` 대신 열 때는 `push`
- **2026-11-10**: 새로고침하면 안 열리던 결함 수정(`87eb8083`, `newsOf` 추가) · 모달은 열 때만 불러온다(`c914fe2e`)
