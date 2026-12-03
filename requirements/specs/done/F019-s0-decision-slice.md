---
id: F019-S0-DECISION
title: 모바일 > RN 폐기와 PWA 결정 슬라이스
created: 2026-11-20
labels: [슬라이스, 모바일]
revised: 2026-12-03
---

## Summary

휴대폰 화면을 RN 앱 대신 같은 origin 의 `/m/*` PWA 로 만드는 결정과 문서 정리 슬라이스를 정의한다.

문서만 바꾼다. 코드 변경은 좁은 화면 안내 문구 `데스크톱으로 이동해 주세요` 하나다.

---

## 범위

| 산출물 | 위치 |
|---|---|
| 결정 | `requirements/decisions/ADR-012-mobile-pwa-zone.md`, ADR-005 의 화면 zone 행 |
| 기획과 계획 | `pm/requirements/specs/in-progress/FEATURE-019-mobile-pwa-install-login.md`, `requirements/specs/in-progress/F019-mobile-pwa-global-plan.md` |
| 리서치 | `requirements/reports/research/2026-11-20-pwa-mobile-zone.md` |
| 새 스펙 | zone 골격, 화면 옮기기, 오프라인과 설치(FE-REQ-071~073) |
| 삭제 | RN 스펙과 리포트 49개, RN 규칙 3개, 관련 PM, BFF, 서버, DB, 프론트 스펙 |

| 규칙 | 내용 |
|---|---|
| zone | 휴대폰 화면 zone 하나. 도메인 zone 원칙의 첫 예외 |
| 경로 | `basePath` 없이 라우트를 `/m` 아래에 둔다 |
| 공개 팁 | `/m` 에 두지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: ADR-012, ADR-005, FE-REQ-071~073, FEATURE-019, RN-REQ-*, FEATURE-007, BFF-REQ-031~034, SRV-REQ-032~035, DB-REQ-025~028, FE-REQ-061 은 이 파일
- **2026-11-20**: 결정, 문서 정리
