---
id: SRV-REQ-124
split_from: SRV-REQ-008
feature: F000
area: srv
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md, pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
title: "뉴스 > 목록 · 북마크 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 뉴스 조회, 감정 표시, 북마크 동작을 정의한다.

뉴스는 새 것부터 나오고, 감정과 관련 종목이 붙고, 북마크는 알림을 만들지 않는다.

---

## Feature Description

### 목록

| 항목 | 동작 |
|---|---|
| 종목별 | 종목을 바꿀 때마다 조회한다 |
| 정렬 | 발행 시각 최신순, 기본 5건 |
| 필드 | 제목, 요약, 이미지, 출처, 발행 시각, `sentiment`, `symbols` |
| 뉴스 없음 | 빈 배열. 가짜 항목을 만들지 않는다 |
| 수집 | 뉴스 수집 작업이 계속 모은다 |

---

### 감정

| 항목 | 동작 |
|---|---|
| 값 | `positive`, `neutral`, `negative`. 그 밖이면 `null` |
| 추정 | 서버가 값을 만들어 채우지 않는다 |
| 쓰임 | 표시만. 판단 점수와 알림에 쓰지 않는다 |

---

### 북마크

| 항목 | 동작 |
|---|---|
| 추가 | `POST /api/news/bookmark` |
| 목록 | `GET /api/news/bookmarks` |
| 해제 | `DELETE /api/news/bookmark/:id`. `:id` 는 뉴스 id |
| `isBookmarked` | 로그인한 요청에만 붙인다. 아니면 필드가 없다(`BFF-REQ-008`) |
| 알림 | 만들지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-008 의 Changelog 에 대응표가 있다
