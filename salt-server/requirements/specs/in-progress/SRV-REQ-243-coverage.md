---
id: SRV-REQ-243
split_from: SRV-REQ-070
feature: F017
area: backend
kind: FIX
title: "뉴스 > AI 본문 덮임 셈 기능 정의"
priority: high
labels: [기능 정의, 뉴스]
created: 2026-12-02
revised: 2026-12-03
status: in-progress
---

## Summary

AI 가 읽을 본문의 덮임률을 셀 때 모음 원천을 분모에서 빼는 동작을 정의한다.

분모는 켜진 매체의 제목이고, 매체 없는 `unmatched` 몫은 `모음 N%` 로 따로 보인다.

---

## Feature Description

### 덮임 셈

| 항목 | 동작 |
|---|---|
| 허용 분모 | `news_outlet.enabled` 인 매체의 제목 |
| 상태 점검의 덮임 줄 | `ok`, `허용`, `막힘`, `모음` 을 보인다 |
| 원천별 점검 | `모음 — 매체 RSS 에 없음` 으로 판정한다 |
| 문턱 | 수집 점검의 본문 덮임 목표값을 그대로 쓴다 |

- 예: `ok 50% · 허용 100% · 막힘 0% · 모음 50%`
- 공시에서 나온 KIS 제목은 공시 경로 덮임으로 세지 않는다. 제목과 접수번호를 잇는 키가 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4, FR-5 이 파일
