---
id: SRV-REQ-106
split_from: SRV-REQ-050
feature: F008
area: server
kind: FUNC
title: "코치 > 해설 > 문장 검사와 스트리밍 기능 정의"
priority: medium
labels: [기능 정의, 코치]
created: 2026-11-02
revised: 2026-12-03
source: "pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md FR-45 · FR-69"
---

## Summary

다듬은 문장을 검사해서 흘리는 동작을 정의한다.

로컬 Claude는 한 줄에 한 문장씩 쓰고, 줄이 끝날 때마다 검사를 통과한 문장만 바로 화면에 흘린다. 검사 전 원문은 나가지 않는다.

---

## Feature Description

### 검사

| 항목 | 규칙 |
|---|---|
| 대상 | 공급자와 무관하게 같은 검사 |
| 항목 | 숫자, 금지어, 명령형, 완곡 권유, 목표가, 방향(극성) |
| 판단 문단 | 문장 단위로 검사한다 |
| 금액 사실(현재가, 거래대금) | 방향을 붙이지 않는다 |
| RSI | 소수 1자리로 넣는다 |

### 로컬 CLI 프롬프트

| 항목 | 내용 |
|---|---|
| 줄 형식 | `판단:`, `근거:`, `주의:`, `뉴스N:` |
| 분석 | 근거끼리 같은 방향인지, 판단이 약해지는 조건, 기사와 판단의 관련이 약함 |
| 금지 | 새 숫자, 가격 수준, 과거 성적 숫자 |

### 스트리밍

| 공급자 | 동작 |
|---|---|
| 토큰 스트림이 있음(Claude) | 템플릿을 먼저 보내지 않는다. 검사를 통과한 문장을 바로 `delta`로 보내고, 빈 칸만 끝에 템플릿으로 `replace` |
| 토큰 스트림이 없음(Gemini, Codex) | 템플릿을 먼저 보내고 끝에 `replace` |

- 원인 줄은 판단 다음, 모델 근거보다 먼저 한 번 보낸다.
- `message.replace`와 `message.done`에 `provider`를 싣는다. 템플릿이면 `null`이다.
- `message.step(polish)` 이름은 공급자와 무관하게 같다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-050` 첫 파일의 대응 줄 참고
