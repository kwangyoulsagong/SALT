---
id: SRV-REQ-226
split_from: SRV-REQ-053
feature: F017
area: server
kind: FUNC
title: "시장 > 소식 측정 태그 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

소식 행에 같은 종류 소식 뒤의 과거 결과를 붙이는 동작을 정의한다.

호재나 악재라는 말 대신 표본, 오른 비율, 평균, 선반영을 붙인다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 붙는 곳 | 국내 소식, 코인 종목 뉴스, `왜 움직였나` 사실 |
| 항목 | `eventKind`, `reaction{ days, sample, upRate, mean }`, `preMove5d`, `label` |
| `label` | `up_usually`, `down_usually`, `mixed`, `few` |
| 원천 | `v_news_reaction` 읽기만 |
| 문턱 | 사전등록 `news-reaction@1`. 서버 설정이 아니다 |
| 새 제목 | 예측의 사전으로 바로 분류 |
| 실패 | 태그만 빼고 소식은 준다 |
| 제목 보관 | 400일. 1년 치를 KIS 한도 맨 뒤에서 채운다 |
| 일정 행 | 태그를 붙이지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 이 파일
