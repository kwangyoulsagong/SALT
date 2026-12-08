---
id: SRV-REQ-255
feature: F000
area: server
kind: FIX
title: "뉴스 > 영문 뉴스 수집 > 수집 원천 목록 기능 정의"
priority: low
labels: [기능 정의, 뉴스, 결함]
created: 2026-12-08
---

## Summary

뉴스 워커의 영문 수집 원천 목록을 정의한다.

영문 원천은 매체 RSS 셋(coindesk · cointelegraph · cryptoslate)이다. 코인 뉴스 집계 API 호출은 뺐다 — 발급 키 없이 자리표시 토큰(`auth_token=free`)으로 불러 늘 403 이었고 저장한 기사가 한 건도 없었다.

---

## Background

- 뉴스 로그: 집계 API 403 이 하루 9 ~ 89번(12-02 ~ 12-08) · 12-02 전 로그 1,339번. `news_articles` 에 그 출처 행 0(지난 7일 출처 13종 전부 RSS)
- 수집 모니터 원천 목록에도 없어 아무도 못 봤다(2026-12-08 수집 점검에서 로그로 찾음)

---

## Feature Description

| 원천 | 상태 |
|---|---|
| coindesk · cointelegraph · cryptoslate RSS | 그대로 — 실패하면 그 원천만 빈 배열 |
| 코인 뉴스 집계 API | 뺌 — 다시 넣으려면 발급 키를 env(`env.ts` 스키마)로 받고 수집 모니터 원천 줄을 같이 더한다 |

- 화면 · BFF 계약 무변경 — 그 출처 행이 원래 0건이다. Swagger `source` 설명에서 그 이름을 뺐다

---

## Requirements

- FR-1: 영문 수집 회차가 집계 API 를 부르지 않는다
- FR-2: 남은 RSS 셋은 전과 같은 기사를 돌려준다

## Acceptance Criteria

- 실제 회차: RSS 셋에서 기사 > 0 · 집계 API 호출 0 · 403 로그 0

## Out of Scope

- 키를 발급받아 집계 API 를 되살리는 일 — 비용 · 약관 결정(사용자)

---

## Changelog

- **2026-12-08**: 새로 씀 · 구현 · done — 루트 `requirements/specs/done/OPS-collect-findings-1208-slice.md`
- 구현: `salt-server/src/news/infrastructure/EnglishNewsFeed.ts` · `salt-server/src/news/presentation/news.routes.ts`(Swagger 설명)
  - 검증: `salt-server/requirements/reports/checklists/SRV-REQ-255.md`
