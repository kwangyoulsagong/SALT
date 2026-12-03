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
- 이미 저장한 기사를 다시 저장해도 성공이다. 같은 기사를 동시에 여러 번 저장해도 모두 성공이고 저장은 하나만 남는다.
- 성공 `204`, 본문 없음

### DELETE /api/app/news/:id/bookmark

- 저장을 푼다. 서버 `DELETE /api/news/bookmark/:id`를 부른다.
- 성공 `204`, 본문 없음

### GET /api/app/news/bookmarks

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `page` | number | 아니오 | 1 이상 정수. 없거나 틀리면 1 |
| `limit` | number | 아니오 | 1 이상 정수, 50을 넘으면 50. 없거나 틀리면 20 |

```json
{
  "items": [
    {
      "id": "473b0b9f-bd76-4278-95f7-02d1593d0e66",
      "title": "U.S. says AI discoveries affect cryptography in use",
      "summary": "U.S. agencies say AI discoveries have exposed weaknesses ...",
      "imageUrl": null,
      "source": "coindesk",
      "url": "https://example.test/a",
      "publishedAt": "2026-12-03T05:10:00.000Z",
      "tag": null
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 2, "totalPages": 1 }
}
```

- 최근에 저장한 기사가 먼저 온다.
- 항목은 뉴스 미리보기와 같은 모양이고 본문 전체는 담지 않는다. 서버가 측정 태그를 주지 않아 `tag`는 늘 `null`이다.
- 서버가 총수를 주지 않으면 이번 쪽까지 받은 기사 수로 센다.
- 개인 응답이라 캐시하지 않는다(`Cache-Control: no-store`).

### Error

| 코드 | 경우 |
|---|---|
| 400 | `:id`가 기사 id(uuid) 모양이 아님. 서버를 부르지 않는다 |
| 401 | 로그인 안 함 |
| 404 | 없는 기사(`NEWS_ARTICLE_NOT_FOUND`), 저장하지 않은 기사 해제(`NEWS_BOOKMARK_NOT_FOUND`) |

---

## API Integration

### 1. 요청 조건

- 저장과 해제는 실패해도 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

- 서버의 4xx는 status와 `code` 그대로 전달한다.
- 알림에는 북마크를 넣지 않는다.

---

## Changelog

- **2026-12-03**: 머지 뒤 재기동한 서버에서 동시 저장을 다시 확인했다(전부 성공 · 저장 하나)
- **2026-12-03**: 같은 기사를 동시에 저장하면 서버가 일부 요청에 `500`을 내던 것을 고쳤다. 서버가 있는지 먼저 묻지 않고, 이미 있으면 아무것도 하지 않는 한 문장으로 넣는다. 같은 모양인 관심 종목 추가는 `SRV-REQ-249`
- 구현: 서버 `salt-server/src/news/domain/ports.ts` · `salt-server/src/news/application/ManageBookmarks.ts` · `salt-server/src/news/infrastructure/PrismaBookmarkRepository.ts`, 테스트 `salt-server/src/news/application/__tests__/news.test.ts`
- **2026-12-03**: 구현 · done. 목록 크기 상한 50, 기사 id 모양 검사(400), 목록 응답 예시를 더했다. 검증 `bff/requirements/reports/checklists/BFF-REQ-148.md`
- 구현: BFF `bff/src/rest/routes/news.routes.ts` · `bff/src/rest/controllers/news.controller.ts` · `bff/src/services/app-news.service.ts` · `bff/src/services/news.viewmodel.ts`, 테스트 `bff/src/rest/controllers/__tests__/news-bookmark.controller.test.ts` · `bff/src/services/__tests__/news.viewmodel.test.ts`
- **2026-12-03**: 새로 씀. 스펙 재작성 중 코드와 대조해 확인한 빈 곳
  - 관련 문서: `FE-REQ-428` · `BFF-REQ-007` · `SRV-REQ-008`
