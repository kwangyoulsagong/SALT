---
id: FE-REQ-129
split_from: FE-REQ-009
area: fe
kind: ARCH
title: "공통 > 프론트 구조 > Next.js 라우팅 구조 정의"
priority: critical
labels: [구조 정의, 공통, architecture, fsd, refactoring, layer-check, migration]
created: 2026-09-09
revised: 2026-12-03
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
reference: https://feature-sliced.design/kr/docs/guides/tech/with-nextjs
---

## Summary

Next.js 라우팅과 FSD 코드를 나누는 구조를 정의한다.

라우팅 파일은 앱 루트의 `app/` 에 두고 `src/` 의 화면을 다시 내보내기만 한다. FSD 코드는 `src/` 에 있다.

---

## Requirements

### 폴더

```
apps/web/
├── app/            Next.js 라우팅
├── pages/          빈 폴더 (README.md 만)
└── src/
    ├── app/        FSD app 레이어 (providers, styles, api-routes)
    ├── pages/
    ├── widgets/
    ├── features/
    └── entities/
```

---

### 라우팅 파일

| 항목 | 요구 |
|---|---|
| 위치 | 앱 루트 `app/**`. `src/` 안에 라우팅을 두지 않는다 |
| 내용 | `@/pages` 와 `@/app` 을 다시 내보내기만 한다. 로직, 데이터 접근, 컴포넌트 정의가 없다 |
| 빈 `pages/` | App Router 를 쓸 때도 둔다. 이유는 `README.md` 에 적는다 |
| Route Handler | 로직은 `src/app/api-routes/` 에 두고 `app/api/**` 가 다시 내보낸다 |
| `middleware.ts`, `instrumentation.ts` | 앱 루트에 둔다 |

- 예: `export { LoginPage as default } from "@/pages/login";`
- 루트 `app/` 은 라우팅이고 `src/app/` 은 FSD 초기화다.

---

### 서버 조회 위치

| 대상 | 위치 |
|---|---|
| BFF 호출 래퍼 | `@repo/web-shared/api` |
| 슬라이스 조회, 캐시, 재검증 | `entities/{slice}/api` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FE-REQ-009-frontend-fsd-layer-structure 에서 나눔
