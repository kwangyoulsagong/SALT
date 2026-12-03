---
id: SRV-REQ-141
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > 거래 습관 > 행동 사실 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

거래 기록에서 습관 사실을 만드는 동작을 정의한다.

서버는 코드와 수치만 주고 문장은 화면이 만들며, 사람을 평가하는 말은 하지 않는다.

---

## Feature Description

### 규칙

| 항목 | 동작 |
|---|---|
| 응답 | 판정에 `factCode`와 `params`를 담는다 |
| 최소 거래 | 3건 미만이면 `insufficient_data` |
| 인격 평가 | `당신은 패닉셀러입니다` 같은 문장을 만들지 않는다 |
| 거래 단위 라벨 | 만들지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
