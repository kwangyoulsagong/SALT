---
id: SLICE-MONEY-DESKTOP-HOUSEHOLD
title: 루트 > 가계부 > 데스크톱 틀 슬라이스
priority: high
labels: [슬라이스, 프론트]
created: 2026-11-19
status: in-progress
revised: 2026-12-03
---

## Summary

가계부의 한 달, 지출 적기, 예산 화면을 데스크톱 틀로 옮기는 슬라이스를 정의한다.

위에 요약 띠, 아래에 날짜로 묶은 쓴 내역과 달력, 오른쪽 사이드에 바로 적기, 봉투, 분류, 착지, 도구가 있다. 서버와 BFF 계약은 바뀌지 않는다.

---

## 범위

### 동작

| 항목 | 값 |
|---|---|
| 금액 | 화면에서 만들지 않는다. 그날 합은 서버 달력 칸, 분류 막대는 서버 행, 예산 합은 서버 `total`. 막대 길이 비율만 화면 |
| 날짜 고르기 | 달력 칸을 누르면 주소가 `?day=` 가 된다 |
| 안 쓴 날 표시 | 고른 날 칸의 버튼 |
| 정보 상자 | 모서리 12, 옅은 채움 꼴 12곳을 정보 상자로 |
| 공용 부품 | `SummaryBand`, `ListRow density="desk"`, `Button size="desk"`, `useDesktopViewport` |
| 1024 미만 | 사이드를 숨기고 도구 링크를 본문 위 한 줄로 |

### 영역

| 영역 | 내용 |
|---|---|
| 프론트 | FE-REQ-060 1단계 |
| 걸침 | FE-REQ-057, FE-REQ-047, FE-REQ-058 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FE-REQ-060 FR-1~7·12·13(가계부 몫) 이 파일
- **2026-11-19**: 신규. 확인 `requirements/reports/checklists/MONEY-desktop-household.md`
