---
id: DB-REQ-041
feature: F016
area: db
kind: SCHEMA
title: "시장 > 왜 움직였나 > 시황 · 공시 제목 스키마 정의"
priority: high
labels: [스키마 정의, 시장]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

국내 시황과 공시 제목을 저장하는 `kr_news_title` 과 종목 연결 표를 정의한다.

제목만 저장하고 본문과 링크는 저장하지 않는다. 제목 하나에 종목을 10개까지 연결하고 400일 보관한다.

---

## Data Definition

### kr_news_title

| 컬럼 | 설명 |
|---|---|
| `serial` | PK. 원천 일련번호 |
| `provider_code`, `provider_name` | 제공처 |
| `kind` | `news` \| `disclosure` |
| `category_code` | 대분류, null |
| `title` | 제목 |
| `promo` | 광고성. 표시와 본문 찾기에서 뺀다 |
| `published_at`, `collected_at` | 게시와 수집 시각 |

- 인덱스: `(published_at)`.

---

### kr_news_title_symbol

| 컬럼 | 설명 |
|---|---|
| `serial`, `code` | PK. 제목을 지우면 같이 지워진다 |
| `published_at` | 게시 시각 |

- 인덱스: `(code, published_at DESC)`.
- 종목 마스터 FK 는 없다. ETN 코드가 섞여 오기 때문이다.

---

### 보존과 조회

| 항목 | 내용 |
|---|---|
| 보존 | 400일. 하루 약 1,400행(관련 종목이 있는 것만), 약 56만 행 |
| 정리 | 장 마감 뒤 하루 한 번, 5,000행씩 |
| 오늘 소식 | 종목 인덱스에서 제목 PK 로. 0.14ms |
| 검색 | 일주일 창의 `ILIKE`. 0.26ms |
| 마이그레이션 | `20261106160000_kr_news_title` |

- 수집 구멍 표는 SRV-REQ-064 가 정한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2, FR-3 DB-REQ-123 · FR-4 DB-REQ-124 · FR-5 DB-REQ-125 · FR-6, FR-7 DB-REQ-126 · 단계 C 예측 표 DB-REQ-127 · FR-8, FR-9 DB-REQ-128
- **2026-11-12**: 보존 30일에서 400일로(측정 태그의 1년 표본)
- **2026-11-10**: 제목에 섞인 제어 문자 39행 정리
- **2026-11-06**: 신규
