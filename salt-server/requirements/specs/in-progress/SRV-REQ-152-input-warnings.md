---
id: SRV-REQ-152
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > 종목 판단 > 투자유의와 재료 신선도 꼬리표 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

거래소 투자유의와 멈춘 재료를 판단에 표시하는 규칙을 정의한다.

판단은 그대로 보여 주고 꼬리표를 붙인다.

---

## Feature Description

### 투자유의

| 항목 | 동작 |
|---|---|
| 꼬리표 | `exchange_warning`과 `cautions`, `checkedAt` |
| 응답 | `exchangeFlag: { warning, cautions[], fetchedAt }` 또는 `null`. 코드는 업비트 원문 |
| 읽기 실패, 3일 넘은 값 | 없는 것으로 본다 |

### 오래된 재료

| 재료 | 기준 |
|---|---|
| 시세 | 30분 |
| 단타 1시간봉 지표 | 3시간(봉 시작 시각) |
| 장기 일봉 지표 | 3일 |

- 꼬리표 `stale_inputs`에 항목과 마지막 시각을 담는다.
- 점수 계산과 원장 발행은 바꾸지 않는다.
- 시각을 모르는 재료는 오래됐다고 하지 않는다. 시장 심리는 보지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
