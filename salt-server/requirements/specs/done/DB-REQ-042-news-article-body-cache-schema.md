---
id: DB-REQ-042
feature: F016
area: database
kind: Schema
source: salt-server/requirements/specs/done/SRV-REQ-054-coin-news-article-body-api.md
title: "뉴스 > 기사 본문 캐시 스키마 정의"
priority: medium
labels: [스키마 정의, 뉴스]
created: 2026-11-09
revised: 2026-12-03
---

## Summary

기사 본문을 저장해 두는 `news_article_body` 표를 정의한다.

기사 한 건이 한 행이고, 본문 단락 배열과 읽기 결과, 읽은 주소를 담는다. 주인은 `news` 영역(`market` 서비스)이다.

---

## Data Definition

### news_article_body

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `key` | text PK | `kr:<일련번호>` 또는 `coin:<기사 id>` |
| `status` | text | `ok`, `not_found`, `failed`(DB 제약) |
| `paragraphs` | jsonb | 글자 배열. 태그는 없다 |
| `url` | text, null | 본문을 읽은 주소 |
| `original_url` | text, null | 언론사 원문 주소 |
| `fetched_at` | timestamp | 다시 찾을지 판단하는 시각 |
| `extractor_version` | int | 본문 뽑기 규칙 판. 다르면 성공한 행도 다시 읽는다 |

---

### 쓰기 · 읽기 · 보존

| 항목 | 규칙 |
|---|---|
| 쓰기 | `INSERT … ON CONFLICT (key) DO UPDATE` 한 문장. 동시에 처음 저장해도 오류가 없다 |
| 읽기 | 기본키 하나. 추가 인덱스 없음 |
| 보존 | 지우지 않는다. 행 수는 열어 본 기사 수다(하루 수십 건) |
| 마이그레이션 | `20261109120000_news_article_body`. 되돌리기는 표 삭제 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 본문 전체 이 파일(`SRV-REQ-054` 의 캐시 표)
- **2026-11-09**: 신규, done. 로컬 운영 DB 적용
