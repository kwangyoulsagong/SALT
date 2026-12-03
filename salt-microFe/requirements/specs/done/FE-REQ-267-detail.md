---
id: FE-REQ-267
split_from: FE-REQ-074
feature: F019
area: frontend
kind: UI
title: "휴대폰 > 종목 상세 > 머리와 패널 UI 정의"
priority: high
labels: [UI 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "#223 에서 홈만 맞췄고 나머지 안쪽은 FE-REQ-072 옮기기 그대로"
---

## Summary

휴대폰 종목 상세 화면의 머리와 패널의 UI를 정의한다.

PC 와 같은 위젯을 쓰고 `/m` 에서만 모양을 바꾼다.

---

## Layout Explanation

### 머리

| 순서 | 표시 |
|---|---|
| 1 | 뒤로 버튼 옆에 아이콘과 이름(22px) |
| 2 | 가격(30px) |
| 3 | 등락 줄(15px): `전일 대비`, 색, 부호 |

- 코인과 국내 모두 전일 종가와 비교한 값이다.
- 머리 요약에는 등장 애니메이션이 없다.

---

### 패널

| Property | Value |
|---|---|
| Background | 흰색 구역 |
| Border Radius | 0 |
| 안쪽 선 | 없음 |
| Padding | 좌우 20px, 위아래 24px |
| 제목 | 22px Bold(`t3`) |
| 구역 사이 | 회색 띠 16px |
| PC | 바뀌지 않음 |

- 코인 상세의 출처 표시는 줄 너비를 넘지 않는다.
- 시나리오 패널 안쪽 배치는 PC 와 같다(`ADR-005`).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-074 에서 나눔. 대응은 그 파일의 Changelog
