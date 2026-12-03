---
id: FE-REQ-262
split_from: FE-REQ-073
feature: F019
area: frontend
kind: UI
title: "휴대폰 > 하단 고정 버튼 > 오프라인 상태 UI 정의"
priority: medium
labels: [UI 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "ADR-012"
---

## Summary

연결이 끊겼을 때 휴대폰 하단 고정 버튼(지출 적기, 저축 넣기)과 시트의 UI를 정의한다.

버튼은 비활성으로 바뀌고 바로 위에 이유 한 줄이 보인다. 시트가 열려 있으면 시트 위쪽에도 같은 줄이 보이고 입력이 모두 비활성이 된다.

---

## Layout Explanation

### 이유 문구

| Property | Value |
|---|---|
| Text | `연결이 끊겨 지금은 적을 수 없어요. 연결되면 다시 눌러 주세요` |
| Typography | 휴대폰 caption, 가운데 정렬, 단어 단위 줄바꿈 |
| Color | `neutral[700]` |
| Margin Bottom | 8px |
| 위치 | 고정 버튼 바로 위, 열린 시트 본문 맨 위 |

### 상태

| 대상 | 연결됨 | 끊김 |
|---|---|---|
| 하단 고정 버튼 | 활성 | 비활성 |
| 이유 문구 | 없음 | 보임 |
| 시트 안 입력과 제출 | 활성 | 비활성 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 의 모양
