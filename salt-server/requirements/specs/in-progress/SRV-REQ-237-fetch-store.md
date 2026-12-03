---
id: SRV-REQ-237
split_from: SRV-REQ-058
feature: F017
area: backend
kind: worker
title: 뉴스 > AI 가 읽는 기사 본문 > 원문 받기와 보관
priority: high
labels: [기능 정의, 뉴스]
created: 2026-11-13
revised: 2026-12-03
status: in-progress (FR-1~5 · 7 done 2026-11-14 · FR-6 줄 done · 목표 개정)
source: "ADR-009 v4 · FEATURE-017 Q6"
---

## Summary

이어진 원문 주소에서 본문을 받아 사실 추출에 넘기고 지우는 동작을 정의한다.

AI 는 허용된 경로 표식이 붙은 본문만 읽는다. 문단은 추출이 끝나거나 7일이 지나면 지우고 해시와 길이만 남긴다.

---

## Feature Description

### 받기

| 항목 | 동작 |
|---|---|
| 회차 | 5분, 한 회차 최대 60건 |
| 속도 | 같은 매체는 1초 간격, 매체 3곳까지 동시 |
| robots | 기사 주소의 robots.txt 를 다시 본다. 막히면 `robots_blocked` |
| 받는 곳 | 공인 주소만. 8초, 3MB 상한 |
| 재시도 | 최대 3번. 간격은 5분, 10분, 20분 |
| 결과 | `ok`(받음), `empty`(본문 없음), `failed`(받기 실패) |

### 보관

| 항목 | 동작 |
|---|---|
| 표 | `news_ai_body`. 사람 화면용 본문 표와 다르다 |
| 키 | 국내 `kr:<일련번호>`, 코인 `coin:<id>`, 공시 `dart:<접수번호>` |
| 경로 표식 | `rss_direct`, `dart`, `coin_rss`, `outlet_list`, `portal` |
| 읽기 허용 | `portal` 과 모르는 값은 AI 가 읽지 않는다(`SRV-REQ-053`) |
| 지우기 | 추출이 끝나거나 7일이 지나면 문단을 지운다. 해시와 길이는 남긴다 |
| 추출 시도 | 3번을 넘으면 사실 0건으로 끝낸다 |

### 본문이 끝내 없을 때

- 패널은 제목만 확인됐다고 알리고 원문 링크를 준다.
- 그 제목은 원인의 사실 근거로 쓰지 않고, 근거 단계를 낮춰 표시한다(`SRV-REQ-053`).
- `unmatched`, `blocked`, `no_outlet`, `robots_blocked` 를 이유별로 남기고 결함으로 센다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4, FR-5, FR-7
- **2026-11-14**: 구현. 표 다섯 추가
