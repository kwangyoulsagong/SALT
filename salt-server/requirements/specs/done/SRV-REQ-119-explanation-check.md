---
id: SRV-REQ-119
split_from: SRV-REQ-061
feature: F008
area: backend
kind: FIX
title: "코치 > 해설 > 등락 기간 문장 검사 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-11-20
revised: 2026-12-03
status: done
source: "FE-REQ-074 검증 2회차에서 찾음"
---

## Summary

해설 문장이 등락을 24시간 값처럼 말하면 버리는 검사를 정의한다.

뉴스가 아닌 칸에서 오르내림을 지난 24시간에 붙인 문장은 화면에 나가지 않는다.

---

## Feature Description

### 검사 `wrong_change_window`

| 문장 | 결과 |
|---|---|
| 등락(%, 오르내림)을 지난 24시간에 붙임 | 버린다 |
| 24시간 거래대금, 거래량 | 통과 |
| `판단 뒤 24시간`, `다음 24시간`, `앞으로 24시간` | 통과 |
| 시장이 24시간 열린다는 말 | 통과 |
| 뉴스 칸의 제목 인용 | 통과 |

- 배치 해설과 스트림 해설이 같은 검사를 쓴다.
- 이미 저장된 해설은 다시 만들지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-061` 첫 파일의 대응 줄 참고
