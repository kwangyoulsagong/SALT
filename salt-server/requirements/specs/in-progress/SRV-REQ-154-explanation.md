---
id: SRV-REQ-154
split_from: SRV-REQ-025
feature: F004
area: srv
kind: API
title: 코치 > 종목 해설 API
priority: critical
labels: [API 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 해설을 읽고 흘려받는 API 를 정의한다.

화면은 종목과 관점만 보낸다. 사실은 서버가 조립한다. 해설은 판단에 막히지 않고 4단 대체로 늘 문장이 있다. 예상 수익은 주지 않는다.

---

## API Specs

모든 경로는 로그인이 필요하고 응답은 `{ success, message, data }` 형식이다.

### GET /api/ai-coach/explanation

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `symbol` | O | 종목 |
| `mode` | O | `scalp`, `long_term` |

| 필드 | 설명 |
|---|---|
| `symbol`, `mode` | 대상 |
| `tier` | `latest`(최신 AI), `previous`(이전 AI), `template`(사실표 문장), `none`(판단 근거만) |
| `aiGenerated`, `provider` | AI 문장인지와 `local_claude`, `local_codex`, `gemini` |
| `generatedAt` | 문장 생성 시각 |
| `sentences` | `{ section, text, citations: [{ id, label, at, url }] }`. 늘 하나 이상 |
| `disclaimer` | 면책 문구 |

`section` 은 `modeReasoning`, `keyDrivers`, `risks`, `newsSummary`, `track`, `miss` 다.

### GET /api/ai-coach/explanation/history

`symbol`, `mode`, `days`(1~14, 기본 7). 응답 `{ symbol, mode, days: [{ tradeDay, generatedAt, action, provider, sentences, dayChangeRate, changeSinceRate }], disclaimer }`.

### GET /api/coach/explain/stream

`symbol`, `mode`. `text/event-stream`.

| 이벤트 | 내용 |
|---|---|
| `snapshot` | 저장된 최신 AI 해설. 이것으로 끝 |
| `sentence` | 검사를 지난 문장 하나 |
| `done` | 저장 끝과 최종 해설 |
| `fallback` | 만들 수 없어 서버 문장 |
| `error` | 스트림 실패 `{ code }` |

15초마다 `: ping` 을 보낸다.

---

## API Integration

### 1. 읽기

| 항목 | 동작 |
|---|---|
| LLM 호출 | `GET explanation` 과 `history` 는 부르지 않는다 |
| 다시 만들기 | AI 최신이 아니면 배치에 알려 다음 회차(10분)에 만든다 |
| 성적 문장 | `track`, `miss` 는 판단 블록과 같은 값으로 서버가 쓰고 맨 뒤에 둔다 |
| 대상 | 사람마다 같은 문장 |
| 뉴스 | 요약은 최대 5줄, 입력 기사만 |

### 2. 스트림

| 항목 | 동작 |
|---|---|
| 공유 | 같은 종목, 모드, 지문은 생성 하나에 여러 요청이 붙는다 |
| 끊김 | 끊겨도 생성은 끝까지 가서 저장한다 |
| 검사 | 검사를 지난 문장만 보낸다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-11, FR-12, FR-20, FR-32, FR-50, FR-51, FR-58
- **2026-11-18**: 원인 단계가 없으면 프롬프트가 원인 줄을 쓰지 않음(`SRV-REQ-060`)
- **2026-11-11**: `POST /api/ai-coach/explain` 삭제. 배치가 만든 저장본을 읽는 방식으로 바꿈
- **2026-09-24**: 요청에서 화면이 보내던 사실을 제거
- **2026-09-22**: 해설에 로그인 요구
