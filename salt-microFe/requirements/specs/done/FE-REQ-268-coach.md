---
id: FE-REQ-268
split_from: FE-REQ-074
feature: F019
area: frontend
kind: UI
title: "휴대폰 > 코치 리포트 > 머리와 안내 UI 정의"
priority: high
labels: [UI 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "#223 에서 홈만 맞췄고 나머지 안쪽은 FE-REQ-072 옮기기 그대로"
---

## Summary

휴대폰 코치 리포트에서 겹치던 제목, 뒤로 링크, 면책 안내의 UI를 정의한다.

---

## Layout Explanation

| 대상 | `/m` 에서 표시 |
|---|---|
| 본문 안의 `‹ 투자` 링크와 제목 | 숨김(앱 머리에 뒤로와 제목이 있다) |
| `다시 만들기` 버튼 | 보임 |
| 면책 안내 | 화면에 고정하지 않고 본문 맨 아래에 둔다(하단 탭과 겹치지 않음) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-074 에서 나눔. 대응은 그 파일의 Changelog
