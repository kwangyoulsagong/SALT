---
id: SRV-REQ-263
feature: F017
area: backend
kind: FEATURE
title: "뉴스 > AI 경로 매체 > 코인 국내 매체 넷 켜기 기능 정의"
priority: high
labels: [기능 정의, 뉴스, 원천]
created: 2026-12-18
status: done (2026-12-18 — 핀포인트뉴스 · 제민일보 · 국제뉴스 · IT타임스 켬, 뉴스 워커 재시작 뒤 적용)
source: requirements/specs/in-progress/monitor-all-green-slice.md
---

## Summary

코인 AI 경로 매체에 국내 매체 넷(핀포인트뉴스 · 제민일보 · 국제뉴스 · IT타임스)을 켜는 동작을 정의한다.

넷의 RSS 를 5분마다 받아 코인 제목(1~2종목 태그)은 원문을 받고, 구글 뉴스 원장 제목 꼬리 `- 매체` 도 같은 RSS 로 잇는다. 뽑힌 사실은 회사 사정 칸에 매체 이름 · 원문 링크로 오른다.

---

## Feature Description

### 켜는 매체

| 매체 | RSS | 원장 이름(구글 뉴스 꼬리) | 약관 판정 |
|---|---|---|---|
| 핀포인트뉴스 | `https://www.pinpointnews.co.kr/rss/allArticle.xml` | `핀포인트뉴스` | ok |
| 제민일보 | `https://www.jemin.com/rss/allArticle.xml` | `제민일보` | ok |
| 국제뉴스 | `https://www.gukjenews.com/rss/allArticle.xml` | `국제뉴스` | ok |
| IT타임스 | `https://www.ittimes.com/rss/allArticle.xml` | `IT타임스` (`Korea IT Times` 는 다른 매체 — 잇지 않는다) | ok |

---

### 판정 근거(2026-12-18 원문)

| 읽은 것 | 내용 |
|---|---|
| 이용약관 제10조 | "사전 승낙 없이 복제, 출판, 전송, 배포, 방송 기타 방법에 의하여 이용하거나 제3자에게 이용하게 할 수 없으며" — 자동 수집 · AI 조항 없음 |
| 저작권보호정책 제2조 | "회사의 승낙 없이 복제, 출판, 전송, 배포, 판매, 변형, 방송 등의 행위를 금지" — 자동 수집 · AI 조항 없음 |
| 기사 하단(매체마다 2건) | `저작권자 © <매체> 무단전재 및 재배포 금지` 뿐 — AI 학습 · 활용 문구 없음 · `noai` 메타 없음 |
| robots | 넷 다 `*` 에 `/admin/`(제민 `/bbs` · `/engine_yonhap/` · `/search_yonhap/`)만 막음 — AI 토큰 7개 전부 허락(서버 판정기) |

- 문장을 싣지 않는다 — 사실만 · 매체 이름 · 원문 링크(디지털투데이와 같은 판정)

---

### 덮는 몫(실측)

| 측정 | 결과 |
|---|---|
| 지금 원장(구글 뉴스 꼬리 넷) | 201제목 — 전부 `no_outlet` 이던 것이 매체 행으로 |
| 실 RSS 한 회차(임시 DB) | 넷 RSS 항목 · 원장 2일 제목에서 본문 20건(IT타임스 8 · 제민 12) |
| 회사 사정 `none` 41종목 중 제목 태그로 걸린 것 | 원장 90일 3종목(KITE · CFG · PROS) · 연구 표본 제목 5종목(+BARD · VTHO) |

- 넷의 코인 기사는 대부분 여러 종목 묶음(급등 · 급락 순위)이라 1~2종목 문턱에 걸린다 — 덮는 몫은 작다. 공식 원천(SRV-REQ-264)이 나머지를 맡는다

---

## Changelog

- **2026-12-18**: 신규 — 사용자 결정 "국내 매체 4곳 + 판단해서 넣을 수 있는 것 다". 약관 · 저작권 정책 · 기사 하단 · robots 를 직접 다시 읽고 켬
- 구현: `salt-server/src/news/domain/Outlets.ts`
