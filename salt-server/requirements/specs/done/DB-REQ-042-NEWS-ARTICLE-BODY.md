---
id: DB-REQ-042
feature: F016
area: database
kind: Schema
title: "뉴스 > 기사 본문 캐시 스키마 정의"
priority: medium
labels: [스키마 정의, 뉴스]
created: 2026-11-09
revised: 2026-12-03
source: salt-server/requirements/specs/done/SRV-REQ-054-NEWS-ARTICLE-BODY.md
---

## Summary

`news_article_body` — 기사 본문을 저장해 두는 캐시 표를 정의한다. `SRV-REQ-054` 의 캐시 표이고, 주인은 `news` 컨텍스트(서비스 `market`)다.

기사 한 건이 한 행이다. 마이그레이션 `20261109120000_news_article_body` 가 새 표 하나를 만든다(되돌리기 = drop).

## Data Definition

### news_article_body

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `key` | text PK | `kr:<일련번호>` · `coin:<기사 id>` |
| `status` | text CHECK(`ok` · `not_found` · `failed`) | 본문을 읽은 결과 |
| `paragraphs` | jsonb `[]` | 글자 배열(태그 0) |
| `url` · `original_url` | text null | 본문을 읽은 주소 · 언론사 원문 |
| `fetched_at` | timestamp | 다시 찾을 때 판정 |
| `extractor_version` | int | 뽑기 규칙 판 — 다르면 찾음도 다시 |

### 쓰기 · 조회 · 보존

| 항목 | 내용 |
|---|---|
| 쓰기 | 한 문장 `INSERT … ON CONFLICT (key) DO UPDATE` — 동시 첫 저장도 오류 없이(`prisma-database.md`) |
| 조회 | PK 하나로 읽는다 — 인덱스 추가 없음 |
| 보존 | 지우지 않는다(행 수 = 연 기사 수, 하루 수십 건). 늘면 `fetched_at` 기준 정리를 그때 정한다 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경: 보존 정리는 아직 검증하지 않은 표(미검증)
- **2026-11-09**: 신규 · done — 로컬 운영 DB 적용
