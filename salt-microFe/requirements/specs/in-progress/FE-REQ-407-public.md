---
id: FE-REQ-407
split_from: FE-REQ-058
feature: F014
area: frontend
kind: FUNC
title: "금융 팁 > 공개 · 검색 노출 기능 정의"
priority: medium
labels: [기능 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

금융 팁의 공개 상태와 검색 노출 동작을 정의한다.

서버가 공개를 켜기 전에는 검색에 노출되지 않고, 켜면 목록과 글이 노출된다.

---

## Feature Description

### 갱신

| 항목 | 동작 |
|---|---|
| 목록 · 글 | 서버에서 그려 60초마다 새로 만든다 |
| 데이터 | 로그인 정보 없이 불러온다. 사용자 값이 없다 |
| 원문 | 서버가 가진 글을 구조 데이터로 받아 그린다 |

---

### 검색 노출

| 화면 | 노출 |
|---|---|
| 기본 | 노출하지 않는다 |
| 목록 · 글, 공개 켜짐 | 노출한다 |
| 확인 필요 글 | 노출하지 않는다 |
| 맞힌 카드 | 늘 노출하지 않는다 |
| 공개 꺼짐 | 글 주소는 없는 화면(404) |

---

### 글 메타

- 출처, 작성일, 검수일, 기준 연도, 유효기한 중 하나라도 없는 글이 있으면 서버 빌드가 실패한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 의 갱신 · FR-8 · 검색 노출
