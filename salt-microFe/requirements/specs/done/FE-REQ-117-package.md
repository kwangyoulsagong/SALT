---
id: FE-REQ-117
split_from: FE-REQ-005
title: 디자인 시스템 > @repo/ui 공개 경로와 품질 구조 정의
priority: high
labels: [구조 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`@repo/ui` 의 공개 경로와 품질 기준을 정의한다.

토큰은 `@repo/ui/tokens`, 컴포넌트는 컴포넌트마다 있는 하위 경로로만 가져온다.

---

## Requirements

### 공개 경로

- 토큰 값은 `@repo/tokens` 에만 둔다. `@repo/ui` 는 CSS 변수로 바꾸기만 한다.
- 앱은 `packages/ui/src/**` 를 직접 가져오지 않는다.
- 예: `@repo/ui/numberText`, `@repo/ui/bottomSheet`, `@repo/ui/useToast`.
- `EmptyState` 는 표 안에서 쓰는 것과 이름이 같아 `@repo/ui/emptyState` 로 따로 공개한다.

---

### 품질

| 항목 | 기준 |
|---|---|
| 스타일 | Vanilla Extract 정적 추출. 런타임 CSS-in-JS 없음 |
| 번들 | 새 컴포넌트 증가분 gzip 12KB 이하 |
| 접근성 | 아이콘 버튼에 이름, 초점 표시 유지, 오르내림은 색과 부호를 함께 |
| 반응형 | 폭 320px 에서 깨지지 않는다 |
| 문서 | 컴포넌트마다 Storybook 이야기, `docs/design-system` 갱신 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
