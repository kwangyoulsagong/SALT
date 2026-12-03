---
id: SRV-REQ-109
split_from: SRV-REQ-052
feature: F016
area: server
kind: FUNC
title: 코치 > 오늘 등락 한 줄 > 저장과 상한 기능 정의
priority: high
labels: [기능 정의, 코치]
created: 2026-11-06
revised: 2026-12-03
status: done
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

만든 문장의 저장, LLM 호출 상한, 끄기 설정, 로그를 정의한다.

시도는 성공이든 실패든 새 행으로 남고 고치지 않는다. `MOVE_SUMMARY=off` 면 배치가 돌지 않고 읽기는 `disabled` 다.

---

## Feature Description

### 저장

| 항목 | 동작 |
|---|---|
| 표 | `move_explanation`(DB-REQ-041) |
| 담는 값 | 종목, 거래일, 지문, 결과 코드, 문장, 인용, 사실 수, 거절 사유, 모델, 프롬프트와 검사 버전, 생성 시각 |
| 지문 | 프롬프트 버전, 검사 버전, 시장, 종목, 거래일, 쓴 사실 id의 해시. 등락 숫자는 넣지 않는다 |
| 같은 지문 | 다시 부르지 않는다. 실패한 시도도 마찬가지다 |
| 고치기 | 고치지 않고 새 행을 만든다 |

---

### 호출 상한

| 항목 | 값 |
|---|---|
| 24시간 상한 | 해설과 같은 상한(호출, 토큰)을 함께 쓴다 |
| 해설 몫 | 해설 배치가 마지막 30회를 남긴다 |
| 뒤 작업 몫 | 한 줄 배치는 사실 추출 몫 60회를 남기고 240회에서 멈춘다 |
| 토큰 상한 초과 | Gemini만 쓰지 않는다 |
| 사용량을 못 읽음 | 그 회차는 쉰다 |
| 사용량 기록 | `purpose: move_summary` |

---

### 끄기

| 설정 | 결과 |
|---|---|
| `MOVE_SUMMARY=off` | 배치 없음, 읽기 `disabled`. 등락 나누기와 사실 목록은 그대로 |
| 해설 LLM(`COACH_EXPLAIN_LLM`) 끔 | 한 줄도 함께 꺼진다 |

- 기본값은 `on` 이다. 품질은 주간 리포트(`move-explain-*.md`)로 보고 나빠지면 끈다.

---

### 로그

- 개수, 사유 코드, 지연, 토큰 수만 남긴다. 프롬프트와 응답 원문은 남기지 않는다.
- `ops/salt.sh status` 에 통과, 검사에서 막힘, LLM 실패 수가 한 줄로 보인다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1·2 이 파일 · FR-3 SRV-REQ-108 · FR-4 SRV-REQ-108·04 · FR-5·6·7·8 SRV-REQ-109. `FEATURE-016` · `ADR-009`, 짝 `SRV-REQ-051` · `DB-REQ-041` · `BFF-REQ-051`
- **2026-11-14**: 뒤에 도는 사실 추출 몫을 남기도록 상한 조정
- **2026-11-12**: 구현. 보이는 성공본 60분 간격, 하루 상한 4에서 8로
- **2026-11-06**: 처음 작성. 평가 문턱 없이 켜기로 정함
