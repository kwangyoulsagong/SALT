---
id: FE-REQ-263
split_from: FE-REQ-073
feature: F019
area: frontend
kind: FUNC
title: "휴대폰 > 하단 고정 버튼 > 오프라인 쓰기 막기 기능 정의"
priority: medium
labels: [기능 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "ADR-012"
---

## Summary

연결이 끊긴 동안 휴대폰에서 기록을 남기지 못하게 막는 동작을 정의한다.

끊기면 지출 적기와 저축 넣기 버튼을 누를 수 없고, 시트가 열린 채 끊기면 안의 입력과 제출을 막는다.

---

## Feature Description

### 막기

| 상황 | 결과 |
|---|---|
| 오프라인 | 하단 고정 버튼을 누를 수 없다 |
| 시트가 열린 채 끊김 | 시트 안 입력과 제출이 한꺼번에 막힌다 |
| 다시 연결 | 바로 풀린다 |

- 보낼 내용을 쌓아 두었다가 나중에 보내지 않는다.
- 성공한 것처럼 화면을 먼저 바꾸지 않는다.
- Background Sync는 쓰지 않는다.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 의 동작
