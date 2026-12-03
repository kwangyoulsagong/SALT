---
id: SRV-REQ-147
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > 종목 판단 > 판단 성적 채점 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 판단을 남기고 결과를 채점해 성적을 만드는 규칙을 정의한다.

같은 종목, 모드, 행동의 지난 판단만 성적과 실패사례가 되며, 다른 신호의 실패를 붙이지 않는다.

---

## Feature Description

### 신호 유형

| 경로 | `signalType` |
|---|---|
| 저장 추천 | `coach.buy`, `coach.sell`, `coach.hold`, `coach.rebalance` |
| 단타 | `scalp.<행동>` |
| 장기 | `long_term.<행동>` |

### 채점

| 항목 | 규칙 |
|---|---|
| 기간 | 단타 24시간, 장기 30일 |
| 후보 | 수익률 > 0.1%(왕복 수수료) |
| 피하기 | 수익률 ≤ 0.1% |
| 관망 | 절댓값이 단타 2%, 장기 10% 안 |
| 종가 | 단타 5분봉, 장기 일봉 |
| 표본 | 같은 종목과 모드는 기간 안 첫 1건 |
| 출처 | `live` 표본만, 현재 규칙 버전만 |

### 성적 응답

| 항목 | 내용 |
|---|---|
| `alwaysUpRate` | 같은 자산군과 모드 판단 전체에서 비용을 넘겨 오른 비율 |
| `excessWinRate` | 적중률 - 기저율. 후보는 항상 오른다, 피하기는 항상 안 오른다와 비교. 관망은 `null` |

- 매핑이 없거나 표본이 0이면 에러가 아니다. `trackRecord.sample: 0`을 그대로 싣는다.
- 합성 표본을 세는 `JUDGMENT_COUNT_SYNTHETIC`은 운영에서 켜면 서버가 뜨지 않는다.
- 단타의 `review_accumulation`, 장기의 `review_short_opportunity`는 나오지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
