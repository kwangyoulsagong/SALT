---
id: BFF-REQ-148
feature: F000
area: bff
kind: API
title: "투자 > 뉴스 > 북마크 API 정의 · 연동"
priority: low
labels: [API 정의, API 연동, 뉴스]
created: 2026-12-03
---

## Summary

뉴스 북마크 추가, 해제, 목록 API를 정의한다.

서버에는 이미 있는 세 API를 화면용 경로로 연다. 셋 다 로그인이 필요하다.

---

## API Specs

### POST /api/app/news/:id/bookmark

- 기사를 저장한다. 서버 `POST /api/news/bookmark` `{ newsId }`를 부른다.
- 성공 `204`

### DELETE /api/app/news/:id/bookmark

- 저장을 푼다. 서버 `DELETE /api/news/bookmark/:id`를 부른다.
- 성공 `204`

### GET /api/app/news/bookmarks

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `page` | number | 아니오 | 기본 1 |
| `limit` | number | 아니오 | 기본 20 |

- 항목은 뉴스 미리보기와 같은 모양이고 본문 전체는 담지 않는다.

### Error

| 코드 | 경우 |
|---|---|
| 401 | 로그인 안 함 |
| 404 | 없는 기사, 저장하지 않은 기사 해제 |

---

## API Integration

### 1. 요청 조건

- 저장과 해제는 실패해도 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

- 서버의 4xx는 그대로 전달한다.
- 알림에는 북마크를 넣지 않는다.

---

## Changelog

- **2026-12-03**: 새로 씀. 스펙 재작성 중 코드와 대조해 확인한 빈 곳
  - 관련 문서: `FE-REQ-428` · `BFF-REQ-007` · `SRV-REQ-008`
