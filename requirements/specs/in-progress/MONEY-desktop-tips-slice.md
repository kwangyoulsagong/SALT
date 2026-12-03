---
id: SLICE-MONEY-DESKTOP-TIPS
title: 루트 > 금융 팁 > 데스크톱 틀 슬라이스
priority: high
labels: [슬라이스, 프론트]
created: 2026-11-20
status: in-progress
revised: 2026-12-03
---

## Summary

금융 팁의 목록, 글, 카드 모음을 데스크톱 틀로 옮기는 슬라이스를 정의한다.

본문 패널에 유효기한이 오른쪽에 붙은 목록 행이 있고, 사이드에 맞힌 카드와 내게 맞춘 팁이 있다. 서버와 BFF 는 바뀌지 않는다.

---

## 범위

### 동작

| 항목 | 값 |
|---|---|
| 썸네일 | 없다 |
| 공개 화면 | 공개, ISR, noindex. HTML 은 사람마다 같다 |
| 서버 페이지 틀 | `@repo/web-shared/ui/frame` 입구. 레이어 규칙의 예외 하나 |
| 내게 맞춘 팁 | `for-me` 를 저축, 가계부 두 맥락으로 부른다. 로그인일 때만, 클라이언트에서 늦게 받는다 |
| 행 합치기 | 같은 글은 한 행. 행이 있으면 다른 맥락 실패를 가리지 않는다. 행이 없고 실패나 degraded 면 `없어요` 대신 실패 표시 |
| 닫기 | 사이드에 없다 |
| 이동 경로의 제목 반복 | 다른 상세 화면과 같은 꼴을 유지한다 |

### 영역

| 영역 | 내용 |
|---|---|
| 프론트 | FE-REQ-060 3단계, 팁 세 화면 (FE-REQ-058), 레이어 표 `tips-for-me` (FE-REQ-009) |
| 걸침 | BFF-REQ-049, FE-REQ-047, FE-REQ-057, FE-REQ-048, FE-REQ-053, FE-REQ-055, FE-REQ-040 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FE-REQ-060 FR-1·10·12·13(팁 몫) 이 파일
- **2026-11-20**: 신규. 확인 `requirements/reports/checklists/MONEY-desktop-tips.md`
