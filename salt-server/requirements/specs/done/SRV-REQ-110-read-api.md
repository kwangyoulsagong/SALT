---
id: SRV-REQ-110
split_from: SRV-REQ-052
feature: F016
area: server
kind: FUNC
title: 코치 > 오늘 등락 한 줄 > 조회 API 정의
priority: high
labels: [API 정의, 코치]
created: 2026-11-06
revised: 2026-12-03
status: done
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

저장된 한 줄을 읽는 API를 정의한다.

읽을 때 LLM을 부르지 않는다. 지금 카드와 저장한 문장을 맞춰 보고 문장 또는 사유 코드를 돌려준다.

---

## API Specs

### GET /api/ai-coach/move-summary

- 한 종목의 오늘 한 줄을 읽는다. 사람 토큰이나 게스트 토큰이 필요하다.

```
GET /api/ai-coach/move-summary
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `asset` | `kr` \| `crypto` | 필수 | 시장 |
| `symbol` | string | 필수 | 종목. 예: `005930` |

#### Response — 200

```json
{
  "success": true,
  "message": "Move Summary Success",
  "data": {
    "date": "2026-11-12",
    "gate": "ok",
    "summary": {
      "text": "같은 날 공급계약 체결 공시가 있었어요[1].",
      "citations": ["kr-news:20261112000123"],
      "label": "ai",
      "generatedAt": "2026-11-12T04:30:00.000Z"
    }
  }
}
```

| 필드 | 설명 |
|---|---|
| `date` | 거래일(KST). `disabled` 면 빈 문자열 |
| `gate` | 아래 표 |
| `summary.text` | 문장. `[k]` 는 `citations[k-1]` |
| `summary.citations` | "왜 움직였나" 응답의 `facts[].id` |
| `summary.label` | `ai`(AI 생성 표시 필요) 또는 `server` |
| `summary.generatedAt` | AI 문장의 생성 시각. 서버 문장은 `null` |

| `gate` | 경우 | `summary` |
|---|---|---|
| `ok` | 오늘 성공한 문장의 인용이 지금 사실에 모두 있음 | `ai` 문장 |
| `quiet` | 조용한 날 | `server` 문장 |
| `pending` | 아직 만들지 않음. 다음 배치 대상에 올린다 | `null` |
| `no_citation` · `guard_blocked` | 지금 지문의 시도가 검사에서 막힘 | `null` |
| `no_split` · `no_card` | 등락 나누기가 없거나 카드가 서지 않는 날 | `null` |
| `disabled` | 꺼짐 | `null` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 파라미터가 틀림 |
| 401 | 토큰 없음 |
| 404 | 카드를 만들 수 없는 종목 |

---

## API Integration

### 1. 조회 동작

- 모든 사람에게 같은 답을 준다.
- 지문이 바뀌었어도 저장한 문장의 인용이 모두 남아 있으면 계속 보여 준다.

### 2. 검증

| 항목 | 기준 |
|---|---|
| 실측(2026-11-12, 국내 3종목) | 3건 통과, 인용 2~4개, 읽기 24~66ms, BFF 경유 54~159ms |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1·2 이 파일 · FR-3 SRV-REQ-108 · FR-4 SRV-REQ-108·04 · FR-5·6·7·8 SRV-REQ-109. `FEATURE-016` · `ADR-009`, 짝 `SRV-REQ-051` · `DB-REQ-041` · `BFF-REQ-051`
- **2026-11-14**: 뒤에 도는 사실 추출 몫을 남기도록 상한 조정
- **2026-11-12**: 구현. 보이는 성공본 60분 간격, 하루 상한 4에서 8로
- **2026-11-06**: 처음 작성. 평가 문턱 없이 켜기로 정함
