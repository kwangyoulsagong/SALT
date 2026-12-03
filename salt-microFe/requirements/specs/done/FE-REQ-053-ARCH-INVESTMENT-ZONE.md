---
id: FE-REQ-053
area: frontend
kind: ARCH
title: 투자 > domain-invest 패키지 구조 정의
priority: high
labels: [구조 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-005-domain-zones.md
---

## Summary

투자 화면 코드를 두는 패키지의 구조를 정의한다(`ADR-005`).

투자의 entities, features, widgets, pages 는 `packages/domain-invest` 에 두고 셸은 가져다 쓰지 않는다.

---

## Requirements

### 위치

- `packages/domain-invest/src/{entities,features,widgets,pages}`
- 여러 zone 이 쓰는 shared 층은 `packages/web-shared`, zone 공용 레이아웃은 `@repo/web-shared/layout`.
- 패키지는 셸 `src` 를 가져오지 않는다.

---

### 경계

- 셸 코드의 `domain-invest` import 는 0이다. lint 와 훅이 막는다.
- 다른 도메인 패키지를 가져오지 않는다.
- 패키지 안 별칭은 zone 앱 `tsconfig` 의 `paths` 로 푼다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2,3,5 FE-REQ-053-02 · FR-4 투자 zone 안 탭(FEATURE-006 이력) · FR-6 Changelog · FR-7 각 REQ Changelog
- **2026-11-20**: 함께 수정: `FE-REQ-060` · `072` · `076`, 로컬 셸 포트 3100 (`OPS-002`)
- **2026-11-19**: 함께 수정: `FE-REQ-047` (글꼴 파일 삭제)
- **2026-11-10 ~ 11-13**: 보유 요약을 `/portfolio` 로(`FE-REQ-069`, `29b9a212`), 비로그인 시세(`ADR-011`), 함께 수정 서버 S3a~S3d
- **2026-11-02 ~ 11-06**: done. 슬라이스 25개 이동, 369 파일 내용 무변경(`b00b0cea`, `20971abf`). 홈 투자 블록을 BFF 카드로(`417076d8`). 셸 → 투자 이동 중앙값 Chromium 455ms, WebKit 447ms. 함께 수정 `FE-REQ-054`, `FE-REQ-013`
- **2026-10-30**: 신규
