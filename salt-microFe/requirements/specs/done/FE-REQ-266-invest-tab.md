---
id: FE-REQ-266
split_from: FE-REQ-074
feature: F019
area: frontend
kind: UI
title: "휴대폰 > 투자 탭 > 바로가기와 종목 로고 UI 정의"
priority: high
labels: [UI 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "#223 에서 홈만 맞췄고 나머지 안쪽은 FE-REQ-072 옮기기 그대로"
---

## Summary

휴대폰 투자 탭의 바로가기 영역과 종목 로고 대체 글자의 UI를 정의한다.

---

## Layout Explanation

### 코치 리포트 행

| Property | Value |
|---|---|
| 모양 | 홈 바로가기 카드와 같음 |
| 아이콘 | 3D `analysis` 32px |
| 구성 | 이름, 보조 설명, 오른쪽 화살표 |

---

### PC 화면 안내

| Property | Value |
|---|---|
| 모양 | 가운데 회색 알약 모양 링크(홈의 `홈 화면 설정` 과 같음) |
| 구성 | 안내 문구와 PC 화면 링크 |

---

### 종목 로고 대체 글자

| 코드 | 대체 글자 |
|---|---|
| 코인 `KRW-BTC` | `BT`(앞의 시장 구분을 뗀다) |
| 숫자만 있는 국내 코드 | 종목 이름 첫 글자. 예: `005930` 삼성전자 → `삼` |

- PC 와 휴대폰 모두 `AssetIcon` 이 같은 규칙으로 만든다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-074 에서 나눔. 대응은 그 파일의 Changelog
