---
id: SRV-REQ-264
feature: F017
area: backend
kind: FEATURE
title: "뉴스 > AI 경로 원천 > 코인 프로젝트 공식 원천 기능 정의"
priority: high
labels: [기능 정의, 뉴스, 원천]
created: 2026-12-18
status: done (2026-12-18 — 원천 20곳 · 14종목. 마이그레이션 적용 + 뉴스 워커 재시작 뒤 운영)
source: requirements/specs/in-progress/monitor-all-green-slice.md
---

## Summary

코인 회사 사정 칸에 프로젝트가 직접 내는 원천(공식 블로그 피드 · GitHub 릴리스)을 쓰는 동작을 정의한다.

원천 하나가 종목 하나에 고정되어 제목 태그 없이 본문 행이 되고, 기존 사실 추출(숫자 원문 대조)이 그대로 읽는다. 사실은 `Polygon Bor GitHub 릴리스` 같은 출처 이름과 원문 링크로 칸에 오른다.

---

## Feature Description

### 원천

| 종목 | 원천 | 종류 |
|---|---|---|
| KITE | Kite AI 변경 기록 `docs.gokite.ai/changelog/rss.xml` | 피드 |
| LPT | Livepeer 블로그 `livepeer.org/blog/feed.xml` · GitHub `livepeer/go-livepeer` | 피드 · 릴리스 |
| SC | Sia 블로그 `sia.tech/blog/feed.xml` · GitHub `SiaFoundation/renterd` · `hostd` · `walletd` | 피드 · 릴리스 |
| ENS | GitHub `ensdomains/ensjs` | 릴리스 |
| VTHO | GitHub `vechain/thor` | 릴리스 |
| CFG | GitHub `centrifuge/protocol` · `centrifuge/sdk` | 릴리스 |
| DATA | GitHub `piplabs/story` | 릴리스 |
| IRYS | GitHub `Irys-xyz/irys` | 릴리스 |
| HUNT | GitHub `Steemhunt/mint.club-v2-sdk` | 릴리스 |
| ARK | GitHub `ArkEcosystem/core` | 릴리스 |
| AKT | GitHub `akash-network/node` | 릴리스 |
| POL | GitHub `0xPolygon/bor` · `0xPolygon/heimdall-v2` | 릴리스 |
| ETC | GitHub `etclabscore/core-geth` | 릴리스 |
| FCT2 | GitHub `FirmaChain/firmachain` | 릴리스 |

---

### 켜짐 판정

| 원천 | 근거(2026-12-18 원문) |
|---|---|
| GitHub 릴리스 | REST API 만 — 이용 정책 "Scraping does not refer to the collection of information through our API" · 약관 D "these Terms do not restrict lawful access to or use of the contents of public repositories by third parties". `api.github.com` robots 404(허락). `github.com/*.atom` 은 robots 가 막아 쓰지 않는다 |
| Kite AI | 약관(docs 서브도메인 포함)에 자동 수집 · AI 조항 없음 · robots 가 AI 봇을 명시 허락 |
| Livepeer 블로그 | 약관은 "breaks the law, harms others, or disrupts or overloads the site" 만 금지 |
| Sia 블로그 | 약관은 "material ... we have not intentionally made available ... through hacking, scraping" 만 금지 |

- 켜짐 = 약관 ok + 받는 주소 robots 가 AI 토큰 전부 허락. 매체와 같은 표에 올라 막으면 받기 · 추출이 곧바로 멈춘다(SRV-REQ-262)

| 넣지 않은 것 | 까닭 |
|---|---|
| ENS 블로그 | 약관 "personal and non-commercial use only" |
| Hive API(@hiveio) | hive.blog 약관 이용 허락이 "for your personal use" |
| Livepeer 포럼 | CC BY-NC-SA(비영리) |
| Numerai 블로그 · 포럼 | 약관이 서브도메인까지 자동 수집 금지 |
| 거래소 공지 API | Open API 약관 "영리목적으로 이용하는 것은 금지" |
| HTML 목록 긁기(ARK · AVNT · FLUID · LSK · VTHO 블로그) | 피드 · API 가 아니라 이번에 넣지 않음 |

---

### 받기

| 항목 | 동작 |
|---|---|
| 간격 | 피드 1시간 · GitHub 6시간 · 실패 뒤 30분 |
| GitHub 한도 | 인증 없이 시간당 60 — 원천 17곳 × 하루 4번. `GITHUB_TOKEN` 이 있으면 쓴다(선택) |
| 고르는 항목 | 시험판 · 초안 빼고 · 게시 365일 안 · 최신 10건 |
| 릴리스 본문 | 응답의 마크다운을 글자 문단으로 — 80자 미만이면 버린다 |
| 피드 항목 | 원문 페이지를 받는다(항목 주소 robots 다시 봄) |
| 제목 | 프로젝트 이름이 없으면 머리에 — `v2.13.0` → `Polygon Bor v2.13.0` |
| 추출 순서 | 원장 제목 뒤(코인 매체 RSS 항목과 같은 뒷줄) |
| 실패 | 원천 하나만 건너뛰고 상태 `failed` 를 남긴다 · 5xx · 응답 없음은 2번 다시 |

---

### 데이터

| 표 | 바뀜 |
|---|---|
| `news_ai_body` | `via` 제약에 `official` 추가(행 · 열 변화 0) · 키 `coin:official:<주소 해시>` |
| `news_outlet` | 원천마다 한 행(`official_…`, 시장 coin) |
| `news_feed_state` | 원천 주소마다 마지막 부른 상태 · 시각 |

---

### 실측(임시 DB · 실 원천 한 회차)

| 종목 | 행 | 90일 | 7일 |
|---|---|---|---|
| AKT | 9 | 7 | 0 |
| ARK | 4 | 1 | 0 |
| CFG | 13 | 9 | 0 |
| DATA | 9 | 2 | 0 |
| ENS | 10 | 10 | 4 |
| ETC | 3 | 0 | 0 |
| FCT2 | 3 | 2 | 1 |
| HUNT | 10 | 10 | 0 |
| IRYS | 7 | 2 | 0 |
| KITE | 10 | 10 | 1 |
| LPT | 19 | 6 | 0 |
| POL | 20 | 15 | 2 |
| SC | 31 | 12 | 2 |
| VTHO | 6 | 1 | 0 |

- 회사 사정 `none` 41종목 중 14종목에 원천 — 받기 실패 0 · 피드 원문 받기 실패 0. 두 번째 회차 부름 0(간격 안)

---

## Changelog

- **2026-12-18**: 신규 — 딥리서치(코인 42종목 공식 채널 전수) 뒤 사용자 결정 "판단했을 때 넣을 수 있는 거 다". 약관 · robots 직접 다시 읽음
- 구현: `salt-server/src/news/domain/OfficialSources.ts` · `salt-server/src/news/domain/Outlets.ts` · `salt-server/src/news/domain/ports.ts` · `salt-server/src/news/domain/index.ts` · `salt-server/src/news/application/CollectAiBodies.ts` · `salt-server/src/news/application/api/index.ts` · `salt-server/src/news/infrastructure/OfficialSourceClient.ts` · `salt-server/src/news/infrastructure/PrismaAiBodyStore.ts` · `salt-server/src/composition.ts` · `salt-server/src/shared/config/env.ts` · `salt-server/src/coach/domain/ports.ts` · `salt-server/prisma/migrations/20261218120000_news_ai_body_via_official/migration.sql` · `salt-server/src/news/domain/__tests__/officialSources.test.ts` · `salt-server/src/news/application/__tests__/collectAiBodies.test.ts` · `salt-server/src/news/infrastructure/__tests__/officialSourceClient.test.ts`
