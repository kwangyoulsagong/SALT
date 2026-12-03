---
id: FE-REQ-152
split_from: FE-REQ-035
feature: F004
area: fe
kind: CHORE
title: "프론트 > 규칙 문서 > 시세 화면 회고 반영 구조 정의"
priority: medium
labels: [구조 정의, fe]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

`FE-REQ-034` 회고에서 나온 규칙을 규칙 문서에 반영하는 기준을 정의한다.

측정 방법과 지연 로딩의 주의점을 적고, 코드와 어긋난 문구를 고친다.

---

## Requirements

| 문서 | 반영 |
|---|---|
| `canvas.md` | 측정 도구가 요소 핸들을 쥐고 있으면 메모리 누수처럼 보인다 |
| `ssr.md`, `performance.md` | 데이터를 받은 뒤 `next/dynamic` 컴포넌트를 부르면 Suspense 때문에 300ms가 걸린다 |
| `api-convention.md` | 없는 `src/api`, `client.get` 예시를 고친다 |
| `streaming-ssr.md`, `performance-frontend.md` | 낡은 문구를 고친다(트레이딩 차트의 `next/dynamic` 서술 포함) |

- BFF와 서버의 규칙 문서는 대상이 아니다.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-8
