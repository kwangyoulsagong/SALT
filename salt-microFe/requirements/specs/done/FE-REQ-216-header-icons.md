---
id: FE-REQ-216
split_from: FE-REQ-051
feature: F000
area: frontend
kind: UI
title: "공통 > SALT 로고 > 머리 로고와 앱 아이콘 UI 정의"
priority: medium
labels: [UI 정의, 공통, 브랜드]
created: 2026-10-30
revised: 2026-12-03
status: done
completed: 2026-11-04
---

## Summary

로고가 놓이는 자리(전역 머리 첫 번째 자리, 파비콘, 앱 아이콘)의 UI를 정의한다.

---

## Layout Explanation

### 머리 로고

| Property | Value |
|---|---|
| 1024px 이상 | 글자 로고, 높이 24px |
| 1024px 미만 | 심볼, 24px |
| 링크 높이 | 36px |
| Border Radius | 9px |
| 포커스 | 2px `border.focus` 테두리 |
| 누르면 | 홈으로 이동 |
| 접근성 이름 | `SALT 홈` |

- 홈 탭과 같은 링크를 써서 미리 그리기와 계측이 똑같이 동작한다.

---

### 파비콘과 앱 아이콘

| 파일 | 내용 |
|---|---|
| `app/icon.svg` | 입체 심볼 |
| `apple-icon.png` | 180px, 흰 바탕, 입체와 물결, 여백 20% |
| `favicon.ico` | 16px과 32px 모두 입체 물방울 |
| `public/m/icons/` | 휴대폰 zone PWA 아이콘 4개 |

- 정적 파일은 `pnpm brand:icons` 가 토큰에서 만든다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-051 에서 나눔. 대응은 그 파일의 Changelog
