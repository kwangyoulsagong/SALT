---
id: FE-REQ-035
feature: F004
area: fe
kind: CHORE
title: "프론트 > HTTP 호출 > axios 제거 구조 정의"
priority: medium
labels: [구조 정의, fe]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

프론트 HTTP 호출을 `apiFetch` 하나로 맞추고 `axios`를 금지하는 구조를 정의한다.

시세 조회와 관심 종목 추가·해제는 모두 `@repo/web-shared/api`의 `apiFetch`를 거치고, `axios`를 가져오면 lint가 실패한다.

---

## Requirements

### 시세 조회

- 시세 조회(`marketApi`)는 모두 `apiFetch`로 부른다.
- 응답이 2xx가 아니면 던진다. 오류는 `status`를 가진다.
- 4xx는 다시 시도하지 않는다.

### 관심 종목 추가·해제

- POST와 DELETE를 `apiFetch`로 부른다.
- `Content-Type: application/json`을 직접 붙인다.
- 토큰은 httpOnly 쿠키라 브라우저가 싣는다. 토큰 헤더를 붙이지 않는다.

### 금지

| 항목 | 값 |
|---|---|
| 규칙 | `no-restricted-imports`의 `axios` |
| 범위 | 셸 앱 `apps/web`과 도메인 패키지의 lint 설정 |
| 메시지 | `` `@repo/web-shared/api` 의 `apiFetch` 를 쓴다. axios 는 GET 하나에 라이브러리 전체를 번들에 넣어 회귀를 세 번 냈다 `` |
| 의존성 | `axios`를 두지 않는다 |

### 바뀌지 않아야 하는 것

| 항목 | 기준 |
|---|---|
| 화면 동작 | 변화 0 |
| 요청 | 메서드, 경로, 본문, 상태 코드 변화 0 |
| First Load JS | 나빠지지 않음. `axios`가 든 청크는 클라이언트 산출물에 없다 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 이 파일 · FR-5~7 FE-REQ-035-02 · FR-8 FE-REQ-035-03
- **2026-11-12**: `@repo/fsd/danger-only-irreversible` lint 추가
- **2026-11-05**: 토큰 헤더 제거(쿠키 세션, `FE-REQ-013` FR-80). `@repo/fsd/no-client-enum-export` lint 추가
- **2026-11-04**: 가계부 패키지에도 같은 금지
- **2026-11-03**: 저축 패키지에도 같은 금지
- **2026-11-02**: 파일 위치가 `@repo/web-shared`, `domain-invest`로 이동 (`FE-REQ-053`)
- **2026-10-28**: 오류 타입을 공용 `ApiError`로 바꿈
- **2026-09-22**: 신설, 구현
