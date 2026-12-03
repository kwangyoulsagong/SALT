---
id: SLICE-MONEY-F2-APP-NAVIGATION
title: 루트 > 공용 > 앱 내비게이션 슬라이스
priority: high
labels: [슬라이스, 프론트]
created: 2026-11-03
status: done
revised: 2026-12-03
---

## Summary

앱 내비게이션과 앱 사이 이동 완화의 슬라이스를 정의한다.

데스크톱은 왼쪽 레일, 좁은 화면은 하단 탭이고 아이콘은 면을 채운 단색 글리프다. 다른 앱 탭은 미리 그려 두고 문서 사이 전환을 건다.

---

## 범위

### 동작

| 항목 | 값 |
|---|---|
| 표시 | `@repo/ui` `AppNavigation`. 라우팅을 모른다 |
| 판정 | `@repo/web-shared/layout` `ZoneNavigation` 이 레지스트리, 미리 그리기, 계측을 붙인다 |
| 탭 목록 | `@repo/core/navigation` 한 벌. 첫 화면이 없는 도메인은 비활성 |
| 미리 그리기 | 로그인 표지 쿠키가 있고 다른 앱 탭일 때만 |
| 정적 파일 | 운영 빌드는 공용 `/_next` 로 합친다. 배포가 합쳐야 한다 (ADR-005) |
| 계측 | `performance.mark` |
| 로그인 판단 | 토큰 하나로 한다. 로그인 화면이 비쳤다가 홈으로 가지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FE-REQ-054 FR-1~7 · FE-REQ-011 · FE-REQ-013 이 파일. 계측 수집처와 정적 저장소는 OPS-001 FR-9·12
- **2026-11-03**: done. `f6587a53`, `5c7218e9`
