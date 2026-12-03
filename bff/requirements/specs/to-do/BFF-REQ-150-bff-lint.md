---
id: BFF-REQ-150
feature: F000
area: bff
kind: NFR
title: "BFF > 공통 > 린트 구조 정의"
priority: medium
labels: [구조 정의, 공통]
created: 2026-12-03
---

## Summary

BFF에 린트를 들인다.

지금 BFF는 `strict` 타입 검사와 테스트만 돌린다. 서버와 프론트는 저장할 때와 `lint` 명령으로 규칙 위반을 막는데, BFF만 그 단계가 없어 쓰지 않는 코드나 값을 돌려주지 않는 분기가 그대로 쌓인다.

---

## Requirements

### 명령

- `npm run lint` 하나로 `src/**` 전체를 검사하고, 경고가 하나라도 있으면 실패한다.
- 설정은 서버와 같은 ESLint 9 평면 설정을 쓴다. 규칙을 새로 만들기보다 서버 설정에서 BFF에 맞는 것을 가져온다.
- 영역 검증(`done-checklist.md` 3절 6번)의 BFF 줄에 `npm run lint`를 더한다.

### 처음 켤 때 정리할 것

2026-12-03 엄격한 타입 검사 옵션으로 센 기존 경고 47건(17파일)이다. 린트를 켜기 전에 정리하거나, 규칙마다 끄는 이유를 설정에 적는다.

| 종류 | 건수 | 예 |
|---|---|---|
| 값을 돌려주지 않는 분기 | 44 | Express 핸들러가 일부 분기에서만 `return` |
| 읽지 않는 변수 · 인자 | 3 | `config/logger.ts` · `rest/middleware/auth.middleware.ts` · `rest/routes/health.routes.ts` |

- 핸들러의 `return res.json(...)`과 `res.json(...)`이 섞인 것은 한쪽으로 맞춘다. 동작은 바뀌지 않아야 하고 기존 테스트가 그대로 통과해야 한다.

### 기계로 막을 것

- BFF 규칙(`bff/CLAUDE.md`) 중 셀 수 있는 것은 린트 규칙으로 옮기는 것을 검토한다. 예: 컨트롤러에서 서버를 직접 부르지 않는다, 금액 기본값을 `0`으로 채우지 않는다(`BFF-REQ-149`에서 찾은 `?? 0`).

---

## Changelog

- **2026-12-03**: 새로 씀. `BFF-REQ-149` 검증 중 BFF에 린트 명령도 도구도 없는 것을 확인
