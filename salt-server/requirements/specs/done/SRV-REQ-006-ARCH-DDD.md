---
id: SRV-REQ-006
area: srv
kind: ARCH
title: "서버 > DDD > 폴더 · 의존 규칙 구조 정의"
priority: critical
labels: [구조 정의, 서버]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

서버 코드를 업무 영역별로 나누는 폴더와 의존 규칙을 정의한다.

영역마다 네 층을 두고, 정한 의존 방향을 어기면 저장할 때와 린트에서 막힌다. 영역 이름은 프론트와 같다.

---

## Requirements

### 폴더

| 항목 | 규칙 |
|---|---|
| 영역의 층 | `domain`, `application`, `infrastructure`, `presentation` |
| 공용 | 모든 영역이 함께 쓰는 것은 `shared` |
| 묶기만 하는 영역 | `application` 과 `presentation` 만 둔다 |
| 다른 영역 | `application/api` 에 공개한 것만 쓴다 |
| 주기 작업 | 실행 시점과 중복 방지만 맡고 일은 `application` 에 시킨다 |
| 영역 목록 | `server-architecture.md` 의 표. 없는 영역 폴더는 만들 수 없다 |

---

### 의존

| 층 | 쓰면 안 되는 것 |
|---|---|
| `domain` | 다른 층, 다른 영역, DB · 웹 · 검증 라이브러리 |
| `application`, `presentation` | `infrastructure` |
| `shared` | 특정 영역 |

- 편집기 훅과 린트가 같은 규칙표 하나를 읽는다.

---

### 이 구조를 고른 이유

- 새 계산 기능을 둘 자리가 영역으로 정해진다.
- 금액 규칙을 담을 자리가 생긴다.
- 프론트와 이름을 맞출 수 있다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~5 · 10~13 이 파일 · FR-20~24 · 40~44 SRV-REQ-006-02 · FR-30~37 SRV-REQ-006-03
- **2026-12-02**: KIS 호출 속도 조절 추가(`SRV-REQ-071`), `SRV-REQ-072` 는 파일만 걸침
- **2026-11-20**: 시세 등락 기준 정정(`SRV-REQ-061` · `FE-REQ-075`)
- **2026-11-09 ~ 11-18**: 호출 속도 조절 · 뉴스 테스트 조립 변경(`SRV-REQ-054` · `SRV-REQ-057` · `SRV-REQ-058` · `BFF-REQ-053` · `FE-REQ-068` · `DB-REQ-017`)
- **2026-11-06**: 서버 S3a 로 `onboarding` · `notification` 영역 은퇴
- **2026-11-04**: DB 오류 코드 분기 차단 린트(`DEV-001`)
- **2026-10-28 ~ 11-02**: 오류 부가 정보, 주봉, 캔들 404 처리, 조사 도구 추가
- **2026-09-18**: 코치 영역 통합(FR-32) 완료
- **2026-09-11**: 구현에 맞춰 FR-12 · 22 · 31 · 32 정정. 남은 영역은 `SRV-REQ-007`, 원장 · 세금은 `DB-REQ-005`~`008` · `SRV-REQ-012`~`019`, 린트 방식은 `FE-REQ-009`
- **2026-09-09**: 처음 씀
- 참조: `SRV-REQ-029`, `DB-REQ-007`, `F008-explain-citations-slice`, `F000-asset-search-slice`, `F004-chart-week-tab-slice`, `SRV-REQ-016`
